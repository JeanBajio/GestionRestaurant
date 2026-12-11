"use client"
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { Link, usePathname, useRouter, useSearch } from "@/lib/nav"
import { io } from "socket.io-client"
import { Activity, ArrowDownToLine, ArrowLeft, Bell, BookOpen, Camera, ChefHat, ChevronDown, ChevronRight, CircleDollarSign, ClipboardList, Clock3, LayoutDashboard, Loader2, LogOut, Pencil, Plus, Receipt, Settings, ShieldCheck, ShoppingBag, Sparkles, Table2, Trash2, Users, UtensilsCrossed, X } from "lucide-react"
import { api, formatAr, roles, statusInfo, type AuditEntry, type Category, type Item, type Order, type OrderStatus, type Payment, type Role, type Table, type User } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { canAccessRoute, homeForRole, isGuestOnlyRoute, isKnownRoute, resolveNextPath, rolesForRoute } from "@/lib/authorization"
import { useAuditQuery, useBillQuery, useCategoriesQuery, useDailyRevenueQuery, useHistoryOrdersQuery, useHistoryPaymentsQuery, useMenuQuery, useMonthlyRevenueQuery, useOrdersQuery, usePaymentsQuery, useTablesQuery, useTodayRevenueQuery, useUsersQuery } from "@/lib/queries"
import { AdminTablesTable, AuditTable, HistoryOrdersTable, HistoryPaymentsTable, RecentOrdersTable, RevenuePaymentsTable, StaffTable } from "@/components/restaurant-tables"
import { HistoryFilterBar } from "@/components/history-filter-bar"
import { useHistoryFiltersUrl, type HistoryTab } from "@/lib/history-filters"
import { RegistrationForm } from "@/components/registration-form"
import { LoginForm } from "@/components/login-form"
import { RouteSkeleton, ChartSkeleton, type RouteSkeletonVariant } from "@/components/ui/skeleton"
import { Select } from "@/components/ui/select"
import { Tooltip } from "@/components/ui/tooltip"
import { CategoryDialog, ConfirmActionDialog, ItemDialog, ReasonDialog, TableDialog } from "@/components/data-dialogs"
import { ProfilePage } from "@/components/profile-page"
import { toast } from "sonner"

// Recharts est chargé uniquement quand la page Recettes est affichée.
const RevenueChart = lazy(() => import("@/components/revenue-chart"))

const NOTIF_SOUND_KEY = "notif_sound_enabled"
export function isNotifSoundEnabled() {
  if (typeof window === "undefined") return false
  return localStorage.getItem(NOTIF_SOUND_KEY) === "1"
}
export function setNotifSoundEnabled(v: boolean) {
  if (typeof window === "undefined") return
  localStorage.setItem(NOTIF_SOUND_KEY, v ? "1" : "0")
}
export function playNotifSound() {
  if (typeof window === "undefined" || !isNotifSoundEnabled()) return
  try {
    const Ctx = (window.AudioContext || (window as any).webkitAudioContext)
    if (!Ctx) return
    const ctx = new Ctx()
    const beep = (at: number, freq: number, dur: number) => {
      const o = ctx.createOscillator()
      const g = ctx.createGain()
      o.type = "sine"
      o.frequency.value = freq
      g.gain.setValueAtTime(0.0001, at)
      g.gain.exponentialRampToValueAtTime(0.18, at + 0.01)
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
      o.connect(g); g.connect(ctx.destination)
      o.start(at); o.stop(at + dur)
    }
    const t = ctx.currentTime
    beep(t, 880, 0.16)
    beep(t + 0.2, 1174, 0.2)
    setTimeout(() => { void ctx.close().catch(() => undefined) }, 800)
  } catch { /* son indisponible */ }
}

// Tableaux vides stables : évite de recréer une référence à chaque rendu,
// ce qui invaliderait inutilement les modèles internes de TanStack Table.
const EMPTY_ITEMS: Item[] = []
const EMPTY_CATEGORIES: Category[] = []
const EMPTY_TABLES: Table[] = []
const EMPTY_ORDERS: Order[] = []
const EMPTY_PAYMENTS: Payment[] = []
const EMPTY_USERS: User[] = []
const EMPTY_AUDIT: AuditEntry[] = []
const EMPTY_DAILY: Array<{ day: string; total: number }> = []
const EMPTY_MONTHLY: Array<{ month: string; total: number }> = []

type BillLine = {
  id?: number
  itemId?: number
  quantity: number
  unitPrice: number
  note?: string
  nom?: string
  name?: string
  total?: number
}

// La visibilité de chaque entrée est déduite de la table RBAC centralisée
// (`canAccessRoute` dans lib/authorization.ts), pas dupliquée ici.
const nav = [
  { label: "Tableau de bord", href: "/tableau-de-bord", icon: LayoutDashboard },
  { label: "Salle", href: "/salle", icon: UtensilsCrossed },
  { label: "Cuisine", href: "/cuisine", icon: ChefHat },
  { label: "Caisse", href: "/caisse", icon: CircleDollarSign },
  { label: "Historique", href: "/historique", icon: ClipboardList },
  { label: "Recettes", href: "/recettes", icon: Activity },
  { label: "Carte & plats du jour", href: "/admin/carte", icon: BookOpen },
  { label: "Tables", href: "/admin/tables", icon: Table2 },
  { label: "Personnel", href: "/admin/personnel", icon: Users },
  { label: "Journal", href: "/admin/journal", icon: ShieldCheck },
] as const
const roleName: Record<Role, string> = { admin: "Administrateur", serveur: "Serveur", cuisinier: "Cuisine", caissier: "Caissier" }
export function useLiveRefresh(onRefresh?: () => void) {
  const { user, token } = useAuth()

  const refresh = useCallback(() => {
    onRefresh?.()
  }, [onRefresh])

  useEffect(() => {
    // Aucun socket tant qu'il n'y a pas de session validée. Les écrans publics
    // (connexion / inscription) n'ont pas d'utilisateur, donc rien ne s'ouvre.
    if (!user || !token || typeof window === "undefined") return

    const apiOrigin = (typeof import.meta !== "undefined" ? (import.meta as any).env?.VITE_API_URL : undefined) ?? "http://localhost:5000/api"
    const socket = io(apiOrigin.replace(/\/api$/, ""), {
      auth: { token },
      transports: ["websocket"],
    })

    socket.on("connect", () => {
      socket.emit("ping")
    })
    socket.on("user:registered", (payload: { nom?: string; login?: string; role_demande?: string }) => {
      if (user.role === "admin") {
        playNotifSound()
        toast.success(`Nouvelle demande de compte : ${payload.nom || payload.login || "Nouveau membre"}`)
      }
      refresh()
    })
    socket.on("user:validated", (payload: { nom?: string; login?: string; role?: string }) => {
      if (user.role === "admin") {
        playNotifSound()
        toast.success(`Compte validé : ${payload.nom || payload.login || "Membre"}`)
      }
      refresh()
    })
    socket.on("order:new", () => {
      if (user.role === "cuisinier" || user.role === "admin") {
        playNotifSound()
        toast.success("Nouvelle commande reçue en cuisine")
      }
      refresh()
    })
    socket.on("order:received", (payload: { serveurId?: number; orderId?: number }) => {
      if (user.role === "serveur" && payload.serveurId === user.id) {
        playNotifSound()
        toast.success(`Commande #${payload.orderId ?? "?"} reçue en cuisine`)
      }
      refresh()
    })
    socket.on("order:ready", (payload: { serveurId?: number; orderId?: number }) => {
      if (user.role === "serveur" && payload.serveurId === user.id) {
        playNotifSound()
        toast.success(`Commande #${payload.orderId ?? "?"} prête à être servie`)
      }
      refresh()
    })
    socket.on("order:served", (payload: { orderId?: number }) => {
      // Côté caisse : rafraîchir automatiquement quand un plat est servi (sans actualisation manuelle).
      if (user.role === "caissier" || user.role === "admin") {
        playNotifSound()
        toast.success(`Commande #${payload.orderId ?? "?"} servie — prête à encaisser`)
      }
      refresh()
    })
    socket.on("item:soldout", (payload: { id?: number; nom?: string }) => {
      if (user.role === "serveur" || user.role === "admin" || user.role === "cuisinier") {
        playNotifSound()
        toast.error(`Article épuisé : ${payload.nom || "inconnu"}`)
      }
      refresh()
    })
    socket.on("presence:changed", () => {
      if (user.role === "admin") refresh()
    })
    socket.on("menu:updated", refresh)

    return () => {
      socket.disconnect()
    }
  }, [user, token, refresh])
}
function StatusBadge({ status }: { status: OrderStatus }) { const s = statusInfo[status]; return <span className={`status status-${s.color}`}><i />{s.label}</span> }
function money(n: number) { return formatAr(n) }
function OrderLines({ order, items, prices = true }: { order: Order; items: Item[]; prices?: boolean }) {
  return (
    <div className="order-lines">
      {order.lines.map((line, i) => {
        const item = items.find((x) => x.id === line.itemId)
        return (
          <div className="order-line" key={`${line.itemId}-${i}`}>
            <span>
              <b>{line.quantity}×</b> {item?.name || "Article"}
              {line.note && <small>{line.note}</small>}
            </span>
            {prices && <strong>{money(line.unitPrice * line.quantity)}</strong>}
          </div>
        )
      })}
    </div>
  )
}
function Panel({ children, className = "" }: { children: React.ReactNode; className?: string }) { return <section className={`panel ${className}`}>{children}</section> }
function ConfirmDialog({ open, title, message, confirmLabel = "Se déconnecter", cancelLabel = "Annuler", onConfirm, onCancel }: { open: boolean; title: string; message: string; confirmLabel?: string; cancelLabel?: string; onConfirm: () => void; onCancel: () => void }) {
  const dialogRef = useRef<HTMLDivElement | null>(null)
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    if (!open) return

    const previousOverflow = document.body.style.overflow
    const previousFocusedElement = document.activeElement as HTMLElement | null
    document.body.style.overflow = "hidden"

    const handleKeydown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault()
        onCancel()
        return
      }

      if (event.key !== "Tab" || !dialogRef.current) return

      const focusable = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>("button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex='-1'])")
      ).filter((element) => !element.hasAttribute("disabled") && element.tabIndex !== -1)

      if (!focusable.length) {
        event.preventDefault()
        return
      }

      const first = focusable[0]
      const last = focusable[focusable.length - 1]
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault(); last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault(); first.focus()
      }
    }

    document.addEventListener("keydown", handleKeydown)
    requestAnimationFrame(() => cancelButtonRef.current?.focus())

    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener("keydown", handleKeydown)
      previousFocusedElement?.focus()
    }
  }, [open, onCancel])

  if (!open) return null

  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div ref={dialogRef} className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="logout-confirm-title" onClick={(event) => event.stopPropagation()}>
        <Panel className="confirm-dialog-card">
          <h3 id="logout-confirm-title">{title}</h3>
          <p>{message}</p>
          <div className="confirm-dialog-actions">
            <button ref={cancelButtonRef} type="button" className="outline-btn" onClick={onCancel}>{cancelLabel}</button>
            <button type="button" className="primary-btn" onClick={onConfirm}>{confirmLabel}</button>
          </div>
        </Panel>
      </div>
    </div>
  )
}
function ResetPasswordDialog({ open, userName, onCancel, onConfirm }: { open: boolean; userName: string; onCancel: () => void; onConfirm: (password: string) => Promise<void> }) {
  const [password, setPassword] = useState("")
  const [confirmation, setConfirmation] = useState("")
  const [busy, setBusy] = useState(false)
  const inputRef = useRef<HTMLInputElement | null>(null)

  useEffect(() => {
    if (!open) return
    setPassword("")
    setConfirmation("")
    setBusy(false)
    const timer = window.setTimeout(() => inputRef.current?.focus(), 50)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!open) return null

  const fieldStyle = { display: "flex", flexDirection: "column" as const, gap: 7, fontSize: 10, fontWeight: 700, color: "#656159", margin: "13px 0" }
  const inputStyle = { width: "100%", height: 42, border: "1px solid #e8e5df", borderRadius: 8, padding: "0 12px", background: "#fbfaf8", fontSize: 13 }

  const submit = async () => {
    if (password.length < 8) {
      toast.error("Le mot de passe doit contenir au moins 8 caractères.")
      return
    }
    if (password !== confirmation) {
      toast.error("Les deux mots de passe ne correspondent pas.")
      return
    }
    setBusy(true)
    try {
      await onConfirm(password)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="confirm-dialog-overlay" onClick={onCancel}>
      <div className="confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="reset-password-title" onClick={(event) => event.stopPropagation()}>
        <Panel className="confirm-dialog-card">
          <h3 id="reset-password-title">Réinitialiser le mot de passe</h3>
          <p>Définissez un nouveau mot de passe pour <b>{userName}</b>. Communiquez-le à la personne concernée ; elle pourra le changer après sa connexion.</p>
          <label style={fieldStyle}>
            Nouveau mot de passe
            <input ref={inputRef} type="password" value={password} onChange={(event) => setPassword(event.target.value)} placeholder="8 caractères minimum" style={inputStyle} />
          </label>
          <label style={fieldStyle}>
            Confirmer le mot de passe
            <input type="password" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void submit() }} placeholder="Répétez le mot de passe" style={inputStyle} />
          </label>
          <div className="confirm-dialog-actions">
            <button type="button" className="outline-btn" onClick={onCancel} disabled={busy}>Annuler</button>
            <button type="button" className="primary-btn" onClick={() => void submit()} disabled={busy}>{busy ? "Réinitialisation…" : "Réinitialiser"}</button>
          </div>
        </Panel>
      </div>
    </div>
  )
}
function Metric({ label, value, hint, icon: Icon, tone = "orange" }: { label: string; value: string; hint: string; icon: typeof Activity; tone?: string }) { return <Panel className="metric"><div className={`metric-icon ${tone}`}><Icon /></div><span className="muted small">{label}</span><strong>{value}</strong><small>{hint}</small></Panel> }
/**
 * Défense en profondeur : la garde globale gère déjà la redirection. Ce
 * composant empêche simplement d'afficher un contenu protégé si l'état
 * d'authentification venait à changer entre deux rendus.
 */
function RequireRole({ children, roles: allowed }: { children: React.ReactNode; roles: Role[] }) {
  const { user, loading } = useAuth();

  if (loading || !user) return <div className="loading">Chargement de votre espace…</div>
  if (user.status !== "actif") return null
  if (!allowed.includes(user.role)) return null
  return <>{children}</>
}
export default function RestaurantApp() {
  const path = usePathname(); const search = useSearch(); const router = useRouter(); const { user, token, signOut, has, loading, sessionExpired } = useAuth()
  const queryClient = useQueryClient()
  const [category, setCategory] = useState(1); const [table, setTable] = useState(1); const [basket, setBasket] = useState<{ id: number; qty: number; note: string }[]>([]); const [discount, setDiscount] = useState(0); const [soundOn, setSoundOn] = useState<boolean>(() => isNotifSoundEnabled()); const [tax, setTax] = useState(0); const [method, setMethod] = useState("Espèces")
  const [exhaustedItemId, setExhaustedItemId] = useState<number | "">("")
  const { values: historyFilters, update: updateHistoryFilters, reset: resetHistoryFilters } = useHistoryFiltersUrl()
  const tab: HistoryTab = historyFilters.tab
  const [receiptDetails, setReceiptDetails] = useState<Payment | null>(null)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [logoutDialogMessage, setLogoutDialogMessage] = useState("")
  const [resetPasswordTarget, setResetPasswordTarget] = useState<User | null>(null)
  const [photoUploadingId, setPhotoUploadingId] = useState<number | null>(null)
  const [itemDialog, setItemDialog] = useState<{ mode: "create" | "edit"; item?: Item } | null>(null)
  const [categoryDialogOpen, setCategoryDialogOpen] = useState(false)
  const [tableDialogTarget, setTableDialogTarget] = useState<{ table?: Table } | null>(null)
  const [confirmAction, setConfirmAction] = useState<{ title: string; description: string; confirmLabel: string; onConfirm: () => Promise<void> | void } | null>(null)
  const [reasonAction, setReasonAction] = useState<{ title: string; description: string; label: string; confirmLabel: string; onConfirm: (reason: string) => Promise<void> | void } | null>(null)
  const photoInputRefs = useRef<Record<number, HTMLInputElement | null>>({})

  const isAuthenticated = Boolean(user && token)
  const isAdmin = user?.role === "admin"
  const canViewFinance = user?.role === "admin" || user?.role === "caissier"
  const canViewHistory = canViewFinance
  const isCaisse = path === "/caisse"
  const route = path || "/"

  const historyParams = useMemo(() => {
    const params: { from?: string; to?: string; date?: string; table?: string; statut?: string } = {}
    if (historyFilters.from) params.from = historyFilters.from
    if (historyFilters.to) params.to = historyFilters.to
    if (historyFilters.table) params.table = historyFilters.table
    if (historyFilters.statut) params.statut = historyFilters.statut
    return params
  }, [historyFilters])

  const revenueRange = useMemo(() => {
    const to = new Date().toISOString().slice(0, 10)
    const from = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
    return { from, to }
  }, [])
  const currentYear = useMemo(() => new Date().getFullYear(), [])

  // Toutes les lectures passent par TanStack Query : cache partagé, déduplication
  // des requêtes et revalidation automatique (focus, reconnexion, socket).
  const menuQuery = useMenuQuery(isAuthenticated)
  const categoriesQuery = useCategoriesQuery(isAuthenticated)
  const tablesQuery = useTablesQuery(isAuthenticated)
  const ordersQuery = useOrdersQuery(isAuthenticated)
  const usersQuery = useUsersQuery(isAuthenticated && isAdmin)
  const paymentsQuery = usePaymentsQuery(isAuthenticated && canViewFinance)
  const auditQuery = useAuditQuery(isAuthenticated && isAdmin)
  const historyOrdersQuery = useHistoryOrdersQuery(historyParams, isAuthenticated && canViewHistory)
  const historyPaymentsQuery = useHistoryPaymentsQuery(historyParams, isAuthenticated && canViewHistory)
  const todayRevenueQuery = useTodayRevenueQuery(isAuthenticated && canViewFinance)
  const dailyRevenueQuery = useDailyRevenueQuery(revenueRange.from, revenueRange.to, isAuthenticated && canViewFinance)
  const monthlyRevenueQuery = useMonthlyRevenueQuery(currentYear, isAuthenticated && canViewFinance)
  const billQuery = useBillQuery(table, isAuthenticated && isCaisse)

  const items = menuQuery.data ?? EMPTY_ITEMS
  const categories = categoriesQuery.data ?? EMPTY_CATEGORIES
  const tables = tablesQuery.data ?? EMPTY_TABLES
  const orders = ordersQuery.data ?? EMPTY_ORDERS
  const users = usersQuery.data ?? EMPTY_USERS
  const payments = paymentsQuery.data ?? EMPTY_PAYMENTS
  const audit = auditQuery.data ?? EMPTY_AUDIT
  const historyOrders = historyOrdersQuery.data ?? EMPTY_ORDERS
  const historyPayments = historyPaymentsQuery.data ?? EMPTY_PAYMENTS
  const cashBill = billQuery.data ?? null
  const todayRevenue = todayRevenueQuery.data ?? 0
  const dailyRevenue = dailyRevenueQuery.data ?? EMPTY_DAILY
  const monthlyRevenue = monthlyRevenueQuery.data ?? EMPTY_MONTHLY

  // Squelette et dépendances propres à chaque route : on n'attend que les
  // données réellement affichées par l'écran courant (pas de blocage global).
  const routeSkeleton: RouteSkeletonVariant | null =
    route === "/tableau-de-bord" ? "dashboard" :
    route === "/salle" ? "room" :
    route === "/cuisine" ? "kitchen" :
    route === "/caisse" ? "cash" :
    route === "/historique" ? "table" :
    route === "/recettes" ? "revenue" :
    route.startsWith("/admin/") ? "table" :
    route.startsWith("/recu/") ? "receipt" : null

  const routeQueries: Array<{ isLoading: boolean }> =
    route === "/tableau-de-bord" ? [ordersQuery, tablesQuery, usersQuery, paymentsQuery] :
    route === "/salle" ? [menuQuery, categoriesQuery, tablesQuery, ordersQuery] :
    route === "/cuisine" ? [ordersQuery, menuQuery, usersQuery] :
    route === "/caisse" ? [tablesQuery, ordersQuery, menuQuery, paymentsQuery, billQuery] :
    route === "/historique" ? [historyOrdersQuery, historyPaymentsQuery, tablesQuery, usersQuery] :
    route === "/recettes" ? [paymentsQuery, historyPaymentsQuery, todayRevenueQuery, dailyRevenueQuery, monthlyRevenueQuery] :
    route === "/admin/carte" ? [menuQuery, categoriesQuery] :
    route === "/admin/tables" ? [tablesQuery, ordersQuery] :
    route === "/admin/personnel" ? [usersQuery] :
    route === "/admin/journal" ? [auditQuery] :
    route.startsWith("/recu/") ? [paymentsQuery, historyPaymentsQuery, ordersQuery, historyOrdersQuery, usersQuery, menuQuery] :
    []
  const routeLoading = isAuthenticated && Boolean(routeSkeleton) && routeQueries.some((query) => query.isLoading)

  const bump = useCallback(() => {
    // Invalidation globale : toutes les vues (tables, dashboard, caisse,
    // historique, recettes) repartent d'un cache cohérent après une action.
    void queryClient.invalidateQueries()
  }, [queryClient])
  useLiveRefresh(bump)


  const tableOptions = useMemo(() => tables.map((t) => ({ id: t.id, number: t.number })), [tables])
  const validPayments = useMemo(() => (historyPayments.length ? historyPayments.filter((p) => p.status === "valide") : payments.filter((p) => p.status === "valide")), [historyPayments, payments])
  const validPaymentsTotal = useMemo(() => validPayments.reduce((sum, payment) => sum + payment.amount, 0), [validPayments])
  const validPaymentsAverage = useMemo(() => validPayments.length ? validPaymentsTotal / validPayments.length : 0, [validPayments, validPaymentsTotal])
  const cashGrand = useMemo(() => {
    const subtotal = orders.filter(o => o.tableId === table && !["payee", "annulee"].includes(o.status)).reduce((total, o) => total + o.lines.reduce((s, l) => s + l.quantity * l.unitPrice, 0), 0)
    if (!cashBill) return subtotal
    return cashBill.total
  }, [cashBill, orders, table])
  const grand = orders.filter(o => o.tableId === table && !["payee", "annulee"].includes(o.status)).reduce((total, o) => total + o.lines.reduce((s,l) => s + l.quantity*l.unitPrice, 0), 0)
  const exportCsv = (fileName: string, rows: Array<Array<string | number>>) => {
    const csv = rows
      .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
      .join("\n")
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = fileName
    link.click()
    URL.revokeObjectURL(url)
  }
  const revenueChartData = useMemo(() => {
    if (!dailyRevenue.length) return [{ day: "Aucune donnée", value: 0 }]
    return dailyRevenue.map((row) => ({ day: row.day, value: Number(row.total ?? 0) }))
  }, [dailyRevenue])
  const renderRevenueByMode = useMemo(() => {
    const byMode = new Map<string, number>()
    validPayments.forEach((payment) => {
      const label = payment.method || "Espèces"
      byMode.set(label, (byMode.get(label) ?? 0) + Number(payment.amount ?? 0))
    })
    return Array.from(byMode.entries()).map(([mode, total]) => ({ mode, total }))
  }, [validPayments])
  const requestLogout = useCallback(() => {
    if (!user) {
      signOut()
      return
    }

    const roleLabel = roleName[user.role]
    const serverWarning = user.role === "serveur" && basket.length > 0 ? " Votre commande en cours, non envoyée, sera perdue." : ""
    setLogoutDialogMessage(`Vous allez quitter votre espace ${roleLabel}.${serverWarning}`)
    setLogoutDialogOpen(true)
  }, [basket.length, signOut, user])

  const confirmLogout = useCallback(() => {
    setLogoutDialogOpen(false)
    signOut()
  }, [signOut])

  const handlePhotoUpload = useCallback(async (itemId: number, file: File | null) => {
    if (!file) return

    const validTypes = ["image/jpeg", "image/png", "image/webp"]
    if (!validTypes.includes(file.type)) {
      toast.error("Format non autorisé. Utilisez JPG, PNG ou WEBP.")
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      toast.error("La photo doit faire moins de 2 Mo.")
      return
    }

    setPhotoUploadingId(itemId)
    try {
      const uploadedImage = await api.menu.uploadImage(itemId, file)
      bump()
      toast.success("Photo mise à jour")
      if (typeof window !== "undefined") {
        const img = document.querySelector(`img[data-item-id="${itemId}"]`) as HTMLImageElement | null
        if (img) {
          img.src = `${uploadedImage}?v=${Date.now()}`
        }
      }
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Erreur de téléversement")
    } finally {
      setPhotoUploadingId(null)
    }
  }, [bump])

  const handlePhotoDelete = useCallback(async (itemId: number) => {
    await api.menu.deleteImage(itemId)
    bump()
    toast.success("Photo supprimée")
  }, [bump])

  const visibleOrders = useMemo(() => [...orders].sort((a, b) => Number(a.createdAt) - Number(b.createdAt)), [orders])
  const title = nav.find(n => n.href === route)?.label || (route === "/reinitialiser" ? "Mot de passe" : route === "/profil" ? "Mon profil" : route.startsWith("/recu") ? "Reçu de paiement" : "Connexion")
  const openReceipt = (id: number) => router.push(`/recu/${id}`)
  const pushStatus = (o: Order, s: OrderStatus) => {
    void api.orders.update(o.id, s).then(() => {
      bump(); toast.success(`Commande #${o.id} : ${statusInfo[s].label.toLowerCase()}`)
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Impossible de mettre à jour la commande"))
  }
  const roleStart = user?.role === "admin" ? "/tableau-de-bord" : user?.role === "serveur" ? "/salle" : user?.role === "cuisinier" ? "/cuisine" : "/caisse"
  const doSend = () => { if (!basket.length) { toast.error("Ajoutez au moins un article à la commande."); return } void api.orders.create({ tableId: table, waiterId: user?.id || 1, status: "envoyee", lines: basket.map(x => ({ itemId: x.id, quantity: x.qty, note: x.note, unitPrice: items.find(i => i.id === x.id)?.price || 0 })) }).then(() => { setBasket([]); bump(); toast.success("Commande envoyée en cuisine") }).catch((error) => toast.error(error instanceof Error ? error.message : "Impossible d’envoyer la commande")) }
  const sidebar = <><div className="brand"><div className="brand-mark"><UtensilsCrossed /></div><div><b>Vary<span>&</span>Co</b><small>GESTION RESTAURANT</small></div></div><nav>{nav.filter(n => canAccessRoute(user, n.href)).map(item => <Link key={item.href} href={item.href} className={`nav-link ${route === item.href ? "active" : ""}`}><item.icon /><span>{item.label}</span>{item.label === "Cuisine" && orders.filter(o => ["envoyee", "recue", "en_preparation"].includes(o.status)).length > 0 && <i className="nav-count" />}</Link>)}</nav><div className="sidebar-bottom"><div className="online"><i /> Serveur local actif</div><Tooltip label="Voir mon profil"><button className="user-chip" onClick={() => router.push("/profil")}><div className="avatar">{user?.name.slice(0,1)}</div><span><b>{user?.name}</b><small>{user ? roleName[user.role] : ""}</small></span><ChevronRight /></button></Tooltip><button className="logout" onClick={requestLogout}><LogOut /> Se déconnecter</button></div></>
  const shell = (content: React.ReactNode) => <div className="app-shell"><aside className="sidebar">{sidebar}</aside><main className="main"><header className="topbar"><div><span className="crumb">Vary&Co <span>/</span> {title}</span></div><div className="topbar-right"><span className="date-label">{new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</span><Link href="/profil" className="avatar small-avatar" title={user ? `${user.name} · ${roleName[user.role]}` : "Mon profil"}>{user?.name.slice(0,1)}</Link></div></header><div className="content">{content}</div><nav className="mobile-nav">{nav.filter(n => canAccessRoute(user, n.href)).slice(0,5).map(n => <Link key={n.href} href={n.href} className={route === n.href ? "active" : ""}><n.icon /><small>{n.label.split(" ")[0]}</small></Link>)}</nav></main></div>
  const heading = (eyebrow: string, headingText: string, desc: string, action?: React.ReactNode) => <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{headingText}</h1><p>{desc}</p></div>{action ? <div className="page-heading-actions">{action}</div> : null}</div>
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false)
  const login = <div className="login-screen"><div className="login-brand"><div className="brand-mark"><UtensilsCrossed /></div><span>Vary<span>&</span>Co</span></div><div className="login-layout"><div className="login-copy"><span className="eyebrow">BONJOUR ET TONGASOA</span><h1>Le service,<br/><em>en toute sérénité.</em></h1><p>Bienvenue chez Vary&Co : chaque commande suit son chemin, de la salle à la caisse.</p><div className="login-decoration"><span>MAHALEO</span><span>•</span><span>MIARAKA</span></div></div><Panel className="login-card"><LoginForm onGoToRegister={() => router.push("/inscription")} onForgotPassword={() => router.push("/reinitialiser")} /></Panel></div><footer className="login-footer">© 2026 Vary&Co <span>·</span> Une belle équipe, un service fluide.</footer></div>
  const registration = <div className="login-screen registration-fixed h-screen overflow-hidden"><div className="login-brand"><div className="brand-mark"><UtensilsCrossed /></div><span>Vary<span>&</span>Co</span></div><div className="login-layout"><div className="login-copy"><span className="eyebrow">REJOIGNEZ L'ÉQUIPE</span><h1>Une place à table,<br/><em>pour chacun.</em></h1><p>Créez votre compte, l'administrateur valide votre accès.</p><div className="login-decoration"><span>MAHALEO</span><span>•</span><span>MIARAKA</span></div></div><RegistrationForm onSubmitted={() => setRegistrationSubmitted(true)} onGoToLogin={() => router.push("/connexion")} /></div><footer className="login-footer">© 2026 Vary&Co <span>·</span> Une belle équipe, un service fluide.</footer></div>
  const registrationSuccess = <div className="center-screen"><Panel className="await-card"><div className="await-icon"><Clock3 /></div><span className="eyebrow">DEMANDE ENVOYÉE</span><h1>Demande envoyée</h1><p>Votre compte sera actif dès que l’administrateur l’aura validé. Vous pourrez alors vous connecter.</p><button className="primary-btn" onClick={() => router.push("/connexion")}>Retour à la connexion</button></Panel></div>

  // Garde d'autorisation centralisée : une seule décision de redirection par
  // rendu. Elle couvre l'absence de session, la session expirée, le compte en
  // attente, les routes inconnues et le RBAC par rôle.
  const guardRedirect = useMemo(() => {
    if (loading) return null

    if (!user) {
      if (isGuestOnlyRoute(route)) return null
      const params = new URLSearchParams()
      const isReturnable = route !== "/en-attente" && route !== "/reinitialiser"
      if (isReturnable) params.set("next", `${route}${search}`)
      if (sessionExpired) params.set("reason", "session")
      const query = params.toString()
      return `/connexion${query ? `?${query}` : ""}`
    }

    // Compte non validé : uniquement l'écran d'attente.
    if (user.status === "en_attente") {
      return route === "/en-attente" ? null : "/en-attente"
    }

    // Compte désactivé : la session sera invalidée par /auth/me ; on renvoie
    // immédiatement vers la connexion.
    if (user.status !== "actif") {
      return "/connexion?reason=disabled"
    }

    // Un utilisateur connecté n'a rien à faire sur les écrans de visite : on
    // honore d'abord `?next=` (retour après connexion), sinon on le renvoie
    // vers l'accueil de son rôle.
    if (isGuestOnlyRoute(route)) {
      return resolveNextPath(new URLSearchParams(search).get("next"), user)
    }

    // Route inconnue ou écran d'attente alors que le compte est actif.
    if (!isKnownRoute(route) || route === "/en-attente") {
      return homeForRole(user.role)
    }

    // RBAC : l'utilisateur doit posséder l'un des rôles de la route.
    const allowed = rolesForRoute(route)
    if (allowed && !allowed.includes(user.role)) {
      return homeForRole(user.role)
    }

    return null
  }, [loading, route, search, sessionExpired, user])

  useEffect(() => {
    if (!guardRedirect) return
    router.replace(guardRedirect)
  }, [guardRedirect, router])

  // Tant qu'une redirection est décidée, on n'affiche pas le contenu de la
  // route (évite le clignotement d'un écran interdit ou de la page de login).
  if (loading || guardRedirect) return <div className="loading">Chargement de votre espace…</div>
  if (route === "/connexion" || route === "/") return login
  if (route === "/inscription") return registrationSubmitted ? registrationSuccess : registration
  if (route === "/en-attente") return <div className="center-screen"><Panel className="await-card"><div className="await-icon"><Clock3 /></div><span className="eyebrow">COMPTE EN ATTENTE</span><h1>Un petit instant…</h1><p>Votre demande est bien reçue. Un administrateur doit valider votre compte et vous attribuer un rôle avant votre première connexion.</p><button className="primary-btn" onClick={() => signOut()}>Se déconnecter</button></Panel></div>
  if (route === "/reinitialiser") return <div className="center-screen"><Panel className="await-card"><button className="back-link" onClick={() => router.back()}><ArrowLeft /> Retour</button><div className="eyebrow">SÉCURITÉ DU COMPTE</div><h1>Changer mon mot de passe</h1><p>Choisissez un mot de passe d&apos;au moins 8 caractères.</p><label>Ancien mot de passe<input id="old-password" type="password" placeholder="••••••••" /></label><label>Nouveau mot de passe<input id="new-password" type="password" placeholder="8 caractères minimum" /></label><button className="primary-btn full" onClick={() => {
  const oldPassword = (document.getElementById("old-password") as HTMLInputElement | null)?.value || ""
  const newPassword = (document.getElementById("new-password") as HTMLInputElement | null)?.value || ""
  if (!oldPassword || !newPassword) {
    toast.error("Saisissez l’ancien et le nouveau mot de passe.")
    return
  }
  if (newPassword.length < 8) {
    toast.error("Le nouveau mot de passe doit contenir au moins 8 caractères.")
    return
  }
  void api.auth.changePassword(oldPassword, newPassword)
    .then(() => {
      toast.success("Mot de passe mis à jour")
      if (typeof window !== "undefined") {
        const loginInput = document.getElementById("login") as HTMLInputElement | null
        if (loginInput) loginInput.value = user?.login || ""
      }
      router.back()
    })
    .catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Impossible de mettre à jour le mot de passe"))
}} >Mettre à jour</button></Panel></div>
  if (!user) {
    return null
  }
  if (routeLoading && routeSkeleton) return shell(<RouteSkeleton variant={routeSkeleton} />)
  let content: React.ReactNode
  if (route === "/tableau-de-bord") content = <RequireRole roles={["admin"]}>{<>{heading(new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()).toUpperCase(), `Bonjour, ${user?.name?.split(' ')[0] || 'Andry'}`, "Voici ce qui se passe au restaurant aujourd’hui.", <button className="outline-btn" onClick={bump}>↻ Actualiser</button>)}<div className="metric-grid"><Metric icon={ShoppingBag} label="Commandes aujourd’hui" value={String(orders.length)} hint="Commandes chargées"/><Metric icon={CircleDollarSign} label="Recette du jour" value={money(payments.filter(p=>p.status==="valide").reduce((a,p)=>a+p.amount,0))} hint="Paiements validés" tone="green"/><Metric icon={Table2} label="Tables occupées" value={`${orders.filter(o=>!["payee","annulee"].includes(o.status)).length} / ${tables.length}`} hint={`${Math.max(tables.length - orders.filter(o=>!["payee","annulee"].includes(o.status)).length, 0)} tables disponibles`} tone="blue"/><Metric icon={Users} label="En attente" value={`${users.filter(u=>u.status==="en_attente").length}`} hint="Demandes à valider" tone="purple"/></div><div className="dashboard-grid"><Panel><div className="panel-heading"><div><h3>Commandes récentes</h3><p>Suivi du service en temps réel</p></div><Link href="/historique">Tout voir →</Link></div><RecentOrdersTable orders={visibleOrders} users={users} tables={tables} loading={ordersQuery.isLoading} /></Panel><Panel className="quick-panel"><div className="panel-heading"><div><h3>Accès rapides</h3><p>Gérez votre établissement</p></div><Settings /></div>{nav.filter(n => canAccessRoute(user, n.href) && n.href !== "/tableau-de-bord").slice(0,4).map(n=><Link className="quick-link" href={n.href} key={n.href}><n.icon/><span>{n.label}</span><b>→</b></Link>)}</Panel></div></>}</RequireRole>
  else if (route === "/profil") content = <>{heading("ESPACE PERSONNEL", "Mon profil", "Consultez vos informations et gérez la sécurité de votre compte.")}<ProfilePage user={user} onDeleteAccount={() => setConfirmAction({
    title: "Supprimer le compte",
    description: "Votre compte sera définitivement supprimé et vous serez redirigé vers la page de connexion. Vos commandes et paiements passés restent dans l’historique. Cette action est irréversible.",
    confirmLabel: "Supprimer le compte",
    onConfirm: async () => {
      await api.auth.deleteAccount()
      setConfirmAction(null)
      signOut({ silent: true })
      toast.success("Votre compte a été supprimé")
    },
  })} /></>
  else if (route === "/salle") content = <RequireRole roles={["serveur"]}>{<>{heading("SERVICE EN SALLE", `Bonjour ${user?.name?.split(' ')[0] || ''}`.trim(), "Choisissez une table et composez votre commande.", <span className="live-indicator"><i/> En direct</span>)}<div className="room-layout"><div className="room-main"><Panel><div className="panel-heading"><div><h3>Votre salle</h3><p>{tables.length} tables · sélectionnez pour commander</p></div><div className="legend"><i className="free"/> Libre <i className="busy"/> Occupée</div></div><div className="table-grid">{tables.map(t=>{ const occupied=orders.some(o=>o.tableId===t.id&&!['payee','annulee'].includes(o.status)); return <button key={t.id} onClick={()=>setTable(t.id)} className={`table-tile ${occupied?"occupied":""} ${table===t.id?"selected":""}`}><Table2/><b>Table {t.number}</b><small>{occupied?"Occupée":"Libre"} · {t.seats} places</small></button> })}</div></Panel><Panel><div className="panel-heading"><div><h3>La carte</h3><p>Ajoutez vos articles à la commande · Table {table}</p></div></div><div className="category-tabs">{categories.map(c=><button key={c.id} className={category===c.id?"selected":""} onClick={()=>setCategory(c.id)}>{c.name}</button>)}</div><div className="menu-grid">{items.filter(i=>i.categoryId===category&&i.available).map(i=><article className="menu-item" key={i.id}><div className="menu-photo">{i.image?<img src={i.image} alt={i.name} loading="lazy" decoding="async"/>:null}{i.special&&<span className="special-tag"><Sparkles/> Plat du jour</span>}</div><div className="menu-item-info"><div><b>{i.name}</b><small>{i.description}</small></div><strong>{money(i.price)}</strong><Tooltip label={`Ajouter ${i.name}`}><button className="add-item" aria-label={`Ajouter ${i.name}`} onClick={()=>setBasket(prev=>prev.some(x=>x.id===i.id)?prev.map(x=>x.id===i.id?{...x,qty:x.qty+1}:x):[...prev,{id:i.id,qty:1,note:""}])}><Plus/></button></Tooltip></div></article>)}</div></Panel></div><aside className="order-sidebar"><Panel className="basket"><div className="panel-heading"><div><h3>Nouvelle commande</h3><p>Table {table}</p></div><span className="basket-count">{basket.reduce((a,b)=>a+b.qty,0)}</span></div>{basket.length?basket.map(x=>{const item=items.find(i=>i.id===x.id)!;return <div className="basket-line" key={x.id}><div className="basket-row"><b>{item.name}</b><strong>{money(item.price*x.qty)}</strong></div><div className="basket-controls"><Tooltip label="Diminuer la quantité"><button aria-label={`Diminuer la quantité de ${item.name}`} onClick={()=>setBasket(v=>v.map(row=>row.id===x.id?{...row,qty:Math.max(1,row.qty-1)}:row))}>−</button></Tooltip><span>{x.qty}</span><Tooltip label="Augmenter la quantité"><button aria-label={`Augmenter la quantité de ${item.name}`} onClick={()=>setBasket(v=>v.map(row=>row.id===x.id?{...row,qty:row.qty+1}:row))}>+</button></Tooltip><input aria-label={`Note pour ${item.name}`} placeholder="Note cuisine…" value={x.note} onChange={e=>setBasket(v=>v.map(row=>row.id===x.id?{...row,note:e.target.value}:row))}/><Tooltip label="Retirer l’article"><button className="remove" aria-label={`Retirer ${item.name}`} onClick={()=>setBasket(v=>v.filter(row=>row.id!==x.id))}><X/></button></Tooltip></div></div>}):<div className="empty-state"><ShoppingBag/><b>Votre commande est vide</b><span>Ajoutez des plats depuis la carte.</span></div>}<div className="basket-total"><span>Sous-total</span><b>{money(basket.reduce((a,x)=>a+(items.find(i=>i.id===x.id)?.price||0)*x.qty,0))}</b></div><button className="primary-btn full touch-btn" onClick={doSend}>Envoyer en cuisine <span>→</span></button></Panel><Panel><div className="panel-heading"><div><h3>Prêtes à servir</h3><p>Vos commandes terminées</p></div><span className="basket-count green-count">{visibleOrders.filter(o=>o.status==="pret").length}</span></div>{visibleOrders.filter(o=>o.status==="pret").map(o=><div className="ready-card" key={o.id}><div><b>Table {o.tableId}</b><small>Commande #{o.id}</small></div><button className="small-primary" onClick={()=>pushStatus(o,"servie")}>Servie</button></div>)}</Panel></aside></div></>}</RequireRole>
  else if (route === "/cuisine") content = <RequireRole roles={["cuisinier"]}>{<>{heading("POSTE CUISINE", `Bonjour ${user?.name?.split(' ')[0] || ''}`.trim(), "Les commandes sont classées de la plus ancienne à la plus récente.", <span className="live-indicator"><i/> En direct</span>)}{orders.some(o=>o.status==="envoyee")&&<div className="kitchen-alert"><Bell/><span><b>Nouvelle commande reçue</b><small>La commande la plus récente est affichée depuis la base · Table {orders[0]?.tableId ?? 1}</small></span><button onClick={()=>{ const next = !isNotifSoundEnabled(); setNotifSoundEnabled(next); setSoundOn(next); if (next) playNotifSound(); toast.success(next ? "Son des notifications activé" : "Son des notifications désactivé"); }}>{soundOn ? "Son activé" : "Activer le son"}</button></div>}<div className="kitchen-board">{["envoyee","recue","en_preparation","pret"].map(st=>{const list=visibleOrders.filter(o=>o.status===st);return <div className="kitchen-column" key={st}><div className="column-title"><span className={`column-dot ${statusInfo[st as OrderStatus].color}`}/><b>{statusInfo[st as OrderStatus].label}</b><span>{list.length}</span></div>{list.map(o=><Panel className="kitchen-card" key={o.id}><div className="kitchen-card-head"><div><b>Table {o.tableId}</b><small>Commande #{o.id} · {users.find(u=>u.id===o.waiterId)?.name || "Serveur"}</small></div><span className="wait-time"><Clock3/> {Math.max(1,Math.floor((Date.now()-o.createdAt)/60000))} min</span></div><OrderLines order={o} items={items} prices={user.role!=="cuisinier"}/>{o.status!=="pret"&&<button className="primary-btn full touch-btn" onClick={()=>pushStatus(o,o.status==="envoyee"?"recue":o.status==="recue"?"en_preparation":"pret")}>{o.status==="envoyee"?"Accuser réception":o.status==="recue"?"En préparation":"Marquer prête"} <span>→</span></button>}</Panel>)}</div>})}</div><Panel className="exhausted-panel"><div><b>Un article est épuisé ?</b><small>Il sera retiré immédiatement de la carte salle.</small></div><Select aria-label="Choisir un article épuisé" value={exhaustedItemId} onChange={e=>setExhaustedItemId(e.target.value ? Number(e.target.value) : "")}><option value="">Choisir un article…</option>{items.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</Select><button className="outline-btn" onClick={()=>{const item=items.find(i=>i.id===exhaustedItemId);if(!item){toast.error("Choisissez un article à signaler");return}void api.menu.updateAvailability(item.id,0).then(()=>{bump();setExhaustedItemId("");toast.success(`${item.name} signalé épuisé`)}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))}}>Signaler épuisé</button></Panel></>}</RequireRole>
  else if (route === "/caisse") content = <RequireRole roles={["caissier"]}>{<>{heading("ENCAISSEMENT", "La caisse", "Consultez l’addition et enregistrez le paiement.", <span className="cash-total"><small>CAISSE DU JOUR</small><b>{money(payments.filter(p=>p.status==="valide").reduce((a,p)=>a+p.amount,0))}</b></span>)}<div className="cash-layout"><Panel><div className="panel-heading"><div><h3>Tables à encaisser</h3><p>Commandes servies en attente de paiement</p></div></div><div className="cash-table-list">{tables.map(t=>{const sum=orders.filter(o=>o.tableId===t.id&&o.status==="servie").reduce((s,o)=>s+o.lines.reduce((v,l)=>v+l.quantity*l.unitPrice,0),0);return <button key={t.id} className={`cash-table ${table===t.id?"selected":""}`} onClick={()=>setTable(t.id)}><div className="table-number">{String(t.number).padStart(2,"0")}</div><span><b>Table {t.number}</b><small>{sum?"Commande prête à payer":"Aucune addition"}</small></span><strong>{sum?money(sum):"—"}</strong><ChevronDown/></button>})}</div></Panel><Panel className="bill-panel"><div className="panel-heading"><div><span className="eyebrow">ADDITION</span><h3>Table {table}</h3></div><Receipt/></div>{cashBill && cashBill.items.length ? cashBill.items.map((item: BillLine, index: number)=><div className="bill-order" key={`bill-${item.itemId ?? item.id ?? "line"}-${index}`}><div className="bill-order-title"><b>{item.name || item.nom || `Article ${index + 1}`}</b><span className="badge-light">{item.quantity} × {money(item.unitPrice)}</span></div><div className="receipt-line"><span>{item.note || ""}</span><b>{money((item.total ?? (item.quantity * item.unitPrice)))}</b></div></div>) : orders.filter(o=>o.tableId===table&&o.status==="servie").map(o=><div key={o.id} className="bill-order"><div className="bill-order-title"><b>Commande #{o.id}</b><StatusBadge status={o.status}/></div><OrderLines order={o} items={items}/></div>)}{!cashBill && orders.filter(o=>o.tableId===table&&o.status==="servie").length===0&&<div className="empty-state"><Receipt/><b>Pas d’addition à encaisser</b><span>Choisissez une table avec une commande servie.</span></div>}<div className="bill-adjust"><label>Remise <select value={discount} onChange={e=>setDiscount(Math.min(10,Number(e.target.value)))}>{[0,5,10].map(n=><option key={n} value={n}>{n} %</option>)}</select></label><label>Taxe (Ar)<input type="number" value={tax} onChange={e=>setTax(Number(e.target.value))}/></label></div><div className="bill-total-row"><span>Sous-total</span><b>{money(cashBill ? cashBill.total : grand)}</b></div><div className="bill-total-row"><span>Remise ({discount} %)</span><b>− {money((cashBill ? cashBill.total : grand) * discount / 100)}</b></div><div className="bill-total-row"><span>Taxe</span><b>{money(tax)}</b></div><div className="grand-total"><span>Total à payer</span><b>{money((cashBill ? cashBill.total : grand) - ((cashBill ? cashBill.total : grand) * discount / 100) + tax)}</b></div><label>Mode de paiement<select value={method} onChange={e=>setMethod(e.target.value)}><option>Espèces</option><option>Mobile money</option><option>Carte</option></select></label><button className="primary-btn full touch-btn" onClick={()=>{const subtotal = cashBill ? cashBill.total : grand; if(!subtotal){toast.error("Aucune commande servie sur cette table");return}void api.bills.create({ tableId: table, mode: method === "Espèces" ? "especes" : method === "Mobile money" ? "mobile_money" : "carte", remise: subtotal * discount / 100, taxe: tax }).then((payment) => { bump(); toast.success("Paiement enregistré"); openReceipt(payment.id) }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Échec du paiement"))}} >Encaisser et éditer le reçu <span>→</span></button></Panel></div></>}</RequireRole>
  else if (route === "/historique") content = <RequireRole roles={["admin","caissier"]}>{<>{heading("VOTRE ACTIVITÉ", "Historique", "Retrouvez toutes les commandes et tous les paiements.", <button className="outline-btn" onClick={()=>{
    const rows = tab === "Commandes" ? historyOrders.map(o => ["Commande #" + o.id, o.tableId, users.find(u=>u.id===o.waiterId)?.name || "Serveur", new Date(o.createdAt).toLocaleDateString("fr-FR"), statusInfo[o.status].label, money(o.lines.reduce((a,l)=>a+l.quantity*l.unitPrice,0))]) : historyPayments.map(p => [p.receipt, `#${p.orderId}`, new Date(p.date).toLocaleDateString("fr-FR"), p.method, money(p.amount), p.status]);
    exportCsv(tab === "Commandes" ? "historique-commandes.csv" : "historique-paiements.csv", [[tab === "Commandes" ? "Commande" : "Reçu", "Table", "Serveur", "Date", "Statut", "Montant"], ...rows]);
    toast.success("Export CSV prêt")
  }}> <ArrowDownToLine/> Exporter</button>)}<Panel><div className="tab-row">{(["Commandes","Paiements"] as HistoryTab[]).map(x=><button className={tab===x?"selected":""} key={x} onClick={()=>updateHistoryFilters({ tab: x, statut: "" })}>{x}</button>)}</div><HistoryFilterBar tab={tab} filters={historyFilters} tables={tables} onChange={updateHistoryFilters} onReset={resetHistoryFilters} /><div className="mt-3.5">{tab === "Commandes" ? (
          <HistoryOrdersTable
            orders={historyOrders}
            users={users}
            loading={historyOrdersQuery.isLoading}
            canCancel={has("admin")}
            onCancel={(order) => setReasonAction({
              title: `Annuler la commande #${order.id}`,
              description: "La commande restera dans l’historique mais ne sera plus préparée.",
              label: "Motif de l’annulation",
              confirmLabel: "Annuler la commande",
              onConfirm: async (reason) => {
                await api.orders.cancel(order.id, reason)
                bump()
                toast.success("Commande annulée et journalisée")
              },
            })}
          />
        ) : (
          <HistoryPaymentsTable
            payments={historyPayments}
            loading={historyPaymentsQuery.isLoading}
            canCancel={has("admin")}
            onCancel={(payment) => setReasonAction({
              title: `Annuler le paiement ${payment.receipt}`,
              description: "Le paiement sera marqué annulé et restera consultable dans l’historique.",
              label: "Motif de l’annulation",
              confirmLabel: "Annuler le paiement",
              onConfirm: async (reason) => {
                await api.bills.cancel(payment.id, reason)
                bump()
                toast.success("Paiement marqué annulé")
              },
            })}
          />
        )}</div></Panel></>}</RequireRole>
  else if (route === "/recettes") { const valid = validPayments; const chart = revenueChartData.length ? revenueChartData : [{day:"Aucune donnée", value:0}]; content=<RequireRole roles={["admin","caissier"]}>{<>{heading("SUIVI FINANCIER", "Recettes", "Les revenus sont calculés uniquement sur les paiements valides.")}<div className="metric-grid four"><Metric icon={CircleDollarSign} label="Aujourd’hui" value={money(todayRevenue)} hint="Paiements confirmés" tone="green"/><Metric icon={Activity} label="Ce mois" value={money(monthlyRevenue.reduce((sum, row) => sum + row.total, 0))} hint="Depuis le 1er du mois"/><Metric icon={Receipt} label="Paiements" value={`${valid.length}`} hint="Transactions valides" tone="blue"/><Metric icon={ShoppingBag} label="Ticket moyen" value={money(valid.length ? validPaymentsAverage : 0)} hint="Par encaissement" tone="purple"/></div><div className="dashboard-grid"><Panel className="chart-panel"><div className="panel-heading"><div><h3>Évolution des recettes</h3><p>Revenus journaliers · en Ariary</p></div></div><div className="chart"><Suspense fallback={<ChartSkeleton />}><RevenueChart data={chart} /></Suspense></div></Panel><Panel><div className="panel-heading"><div><h3>Détail des paiements</h3><p>Par mode de règlement</p></div></div>{renderRevenueByMode.length ? renderRevenueByMode.map(m=><div className="payment-mode" key={m.mode}><span>{m.mode}</span><b>{money(m.total)}</b></div>) : <div className="empty-state"><Receipt/><b>Aucun paiement validé</b></div>}</Panel></div><Panel><div className="panel-heading"><div><h3>Paiements récents</h3><p>Historique validé de la période</p></div><button className="outline-btn" onClick={()=>{const csvRows = [ ["Reçu","Date","Mode","Montant","Statut"], ...valid.map(p => [p.receipt, new Date(p.date).toLocaleString("fr-FR"), p.method, p.amount, p.status]) ]; exportCsv("recettes.csv", csvRows); toast.success("Export CSV prêt"); }}><ArrowDownToLine/> Exporter CSV</button></div><RevenuePaymentsTable payments={valid} loading={paymentsQuery.isLoading} /></Panel></>}</RequireRole> }
  else if (route === "/admin/carte") content=<RequireRole roles={["admin"]}>{<>{heading("CONFIGURATION", "Carte & plats du jour", "Gérez les catégories, les prix et les disponibilités.", <button className="primary-btn" onClick={() => setItemDialog({ mode: "create" })}><Plus/> Nouvel article</button>)}<div className="admin-menu-layout"><Panel><div className="panel-heading"><div><h3>Catégories</h3><p>Organisation de votre carte</p></div><Tooltip label="Nouvelle catégorie"><button className="icon-button" aria-label="Nouvelle catégorie" onClick={() => setCategoryDialogOpen(true)}><Plus/></button></Tooltip></div>{categories.map(c=><button className={`category-manage ${category===c.id?"selected":""}`} key={c.id} onClick={()=>setCategory(c.id)}>{c.name}<ChevronDown/></button>)}</Panel><Panel><div className="panel-heading"><div><h3>Articles du menu</h3><p>{items.filter(i=>i.categoryId===category).length} articles · prix en Ariary</p></div></div>{items.filter(i=>i.categoryId===category).map(i=><div className="manage-item" key={i.id}><img data-item-id={i.id} src={i.image} alt={i.name} loading="lazy" decoding="async" /><div className="manage-name"><b>{i.name}{i.special&&<span className="special-tag inline">Plat du jour</span>}</b><small>{i.description||"Sans description"}</small></div><b>{money(i.price)}</b><div className="manage-actions" style={{ display: "flex", alignItems: "center", gap: 8 }}><Tooltip label="Modifier"><button className="icon-action" type="button" onClick={() => setItemDialog({ mode: "edit", item: i })} aria-label={`Modifier ${i.name}`}><Pencil/></button></Tooltip><input ref={(element) => { photoInputRefs.current[i.id] = element; }} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const file = event.target.files?.[0] ?? null; void handlePhotoUpload(i.id, file); event.target.value = ""; }} /><Tooltip label={photoUploadingId === i.id ? "Téléversement en cours…" : "Changer la photo"}><button className="icon-action" type="button" onClick={() => photoInputRefs.current[i.id]?.click()} aria-label={`Changer la photo de ${i.name}`} disabled={photoUploadingId === i.id}>{photoUploadingId === i.id ? <Loader2 className="spin"/> : <Camera/>}</button></Tooltip>{i.image && !String(i.image).includes("item-placeholder.svg") && <Tooltip label="Supprimer la photo"><button className="icon-action danger" type="button" onClick={() => setConfirmAction({ title: "Supprimer la photo", description: `La photo de « ${i.name} » sera remplacée par l’image par défaut.`, confirmLabel: "Supprimer la photo", onConfirm: () => handlePhotoDelete(i.id) })} aria-label={`Supprimer la photo de ${i.name}`}><Trash2/></button></Tooltip>}</div><button className={`availability ${i.available?"on":"off"}`} onClick={()=>{void api.menu.updateAvailability(i.id, !i.available ? 1 : 0).then(()=>{bump(); toast.success(i.available ? "Article disponible" : "Article épuisé")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))}}>{i.available?"Disponible":"Épuisé"}</button></div>)}</Panel></div></>}</RequireRole>
  else if (route === "/admin/tables") content=<RequireRole roles={["admin"]}>{<>{heading("CONFIGURATION", "Tables", "Configurez votre plan de salle.", <button className="primary-btn" onClick={() => setTableDialogTarget({})}><Plus/> Ajouter une table</button>)}<Panel><AdminTablesTable
          tables={tables}
          orders={orders}
          loading={tablesQuery.isLoading}
          onEdit={(entry) => setTableDialogTarget({ table: entry })}
          onRemove={(entry) => setConfirmAction({
            title: `Supprimer la table ${entry.number}`,
            description: "La table sera retirée du plan de salle. Les commandes passées restent dans l’historique.",
            confirmLabel: "Supprimer la table",
            onConfirm: async () => {
              await api.tables.remove(entry.id)
              bump()
              toast.success("Table supprimée")
            },
          })}
        /></Panel></>}</RequireRole>
  else if (route === "/admin/personnel") content=<RequireRole roles={["admin"]}>{<>{heading("ÉQUIPE", "Personnel", "Validez les accès et gérez les rôles de votre équipe.", <button className="primary-btn" onClick={()=>toast("Les nouvelles inscriptions apparaîtront ici.")}><Plus/> Ajouter un compte</button>)}<div className="pending-banner"><div className="pending-icon"><Clock3/></div><div><b>{users.filter(u=>u.status==="en_attente").length} demande en attente</b><small>Attribuez un rôle pour activer ce compte.</small></div></div><Panel><StaffTable
          users={users}
          canManage={has("admin")}
          loading={usersQuery.isLoading}
          onValidate={(entry, role) => {
            void api.users.validate(entry.id, role).then(() => {
              bump()
              toast.success("Compte validé")
            }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Validation impossible"))
          }}
          onToggleStatus={(entry) => {
            void api.users.update(entry.id, { status: entry.status === "actif" ? "inactif" : "actif" }).then(() => {
              bump()
              toast.success("Statut mis à jour")
            }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))
          }}
          onResetPassword={(entry) => setResetPasswordTarget(entry)}
          onRemove={(entry) => setConfirmAction({
            title: "Supprimer ce compte",
            description: `Le compte de ${entry.name} sera définitivement supprimé. Cette action est irréversible.`,
            confirmLabel: "Supprimer le compte",
            onConfirm: async () => {
              await api.users.remove(entry.id)
              bump()
              toast.success("Compte supprimé")
            },
          })}
        /></Panel><ResetPasswordDialog open={!!resetPasswordTarget} userName={resetPasswordTarget?.name || ""} onCancel={()=>setResetPasswordTarget(null)} onConfirm={async (password)=>{ if(!resetPasswordTarget) return; try { await api.users.resetPassword(resetPasswordTarget.id, password); bump(); toast.success("Mot de passe réinitialisé"); setResetPasswordTarget(null) } catch { /* le message d’erreur est déjà affiché par l’API */ } }} /></>}</RequireRole>
  else if (route === "/admin/journal") content=<RequireRole roles={["admin"]}>{<>{heading("TRAÇABILITÉ", "Journal d’audit", "Les actions sensibles sont conservées et consultables ici.")}<Panel><div className="panel-heading"><div><h3>Dernières activités</h3><p>300 dernières actions · non modifiables</p></div><span className="status status-slate"><i/>{audit.length} entrées</span></div><AuditTable entries={audit} loading={auditQuery.isLoading} /></Panel></>}</RequireRole>
  else if (route.startsWith("/recu/")) {
    const paymentId = Number(route.split("/recu/")[1])
    const payment = [...payments, ...historyPayments].find((entry) => entry.id === paymentId) ?? null
    const order = payment ? ([...orders, ...historyOrders].find((entry) => entry.id === payment.orderId) ?? null) : null
    const waiter = order ? users.find((entry) => entry.id === order.waiterId) : undefined
    const serveur = waiter?.name || (order ? "—" : "?")
    const tableNum = payment?.tableId ?? order?.tableId ?? table
    const lines = order?.lines?.length
      ? order.lines
      : payment?.items?.length
        ? payment.items
        : [{ itemId: 0, quantity: 1, note: "Encaissement", unitPrice: payment?.amount ?? 0 }]
    const subtotal = Number(payment?.subtotal ?? lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0))
    const discountAmount = Number(payment?.discount ?? 0)
    const taxAmount = Number(payment?.tax ?? 0)
    const totalPaid = Number(payment?.amount ?? (subtotal - discountAmount + taxAmount))
    const discountPct = subtotal > 0 ? Math.round((discountAmount / subtotal) * 100) : 0
    content = (
      <RequireRole roles={["admin", "caissier"]}>
        <>
          <div className="receipt-actions">
            <button className="back-link" onClick={() => router.push("/caisse")}><ArrowLeft /> Retour à la caisse</button>
            <button className="primary-btn" onClick={() => window.print()}>Imprimer le reçu <Receipt /></button>
          </div>
          <div className="receipt-paper">
            <div className="receipt-logo">
              <div className="brand-mark"><UtensilsCrossed /></div>
              <h2>Vary&amp;Co</h2>
              <small>CUISINE MALGACHE &amp; CONVIVIALE</small>
            </div>
            <div className="receipt-rule" />
            <div className="receipt-center">
              <b>REÇU DE PAIEMENT</b>
              <span>{payment?.receipt ?? `REC-${paymentId || "?"}`}</span>
              <span>{new Date(payment?.date ?? Date.now()).toLocaleString("fr-FR", { day: "2-digit", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <div className="receipt-rule dashed" />
            <div className="receipt-meta"><span>N° de reçu</span><b>{payment?.receipt ?? "?"}</b></div>
            <div className="receipt-meta"><span>Table</span><b>Table {tableNum}</b></div>
            <div className="receipt-meta"><span>Commande</span><b>{payment?.orderId ? `#${payment.orderId}` : (order ? `#${order.id}` : "?")}</b></div>
            <div className="receipt-meta"><span>Serveur</span><b>{serveur}</b></div>
            <div className="receipt-meta"><span>Mode de paiement</span><b>{payment?.method ?? "Espèces"}</b></div>
            <div className="receipt-meta"><span>Statut</span><b>{payment?.status === "annule" ? "Annulé" : "Payé"}</b></div>
            <div className="receipt-rule dashed" />
            <div className="receipt-items">
              <div className="receipt-header"><b>ARTICLE</b><b>QTÉ</b><b>P.U.</b><b>MONTANT</b></div>
              {lines.map((line, index) => {
                const item = items.find((entry) => entry.id === line.itemId)
                const name = item?.name || line.name || `Article ${index + 1}`
                return (
                  <div className="receipt-item receipt-item-cols" key={`${line.itemId}-${index}`}>
                    <span className="receipt-item-name">{name}{line.note ? <small>{line.note}</small> : null}</span>
                    <b className="receipt-item-qty">{line.quantity}</b>
                    <b className="receipt-item-pu">{money(line.unitPrice)}</b>
                    <b className="receipt-item-mt">{money(line.quantity * line.unitPrice)}</b>
                  </div>
                )
              })}
            </div>
            <div className="receipt-rule dashed" />
            <div className="receipt-total-row"><span>Sous-total</span><b>{money(subtotal)}</b></div>
            <div className="receipt-total-row"><span>Remise{discountPct > 0 ? ` (${discountPct} %)` : ""}</span><b>{discountAmount > 0 ? `- ${money(discountAmount)}` : money(0)}</b></div>
            <div className="receipt-total-row"><span>TVA / Taxe</span><b>{money(taxAmount)}</b></div>
            <div className="receipt-rule" />
            <div className="receipt-total-row grand"><span>TOTAL PAYÉ</span><b>{money(totalPaid)}</b></div>
            <div className="receipt-rule dashed" />
            <div className="receipt-center receipt-thanks">
              <b>Misaotra betsaka !</b>
              <span>Merci de votre visite chez Vary&amp;Co</span>
              <small>À très bientôt</small>
            </div>
          </div>
        </>
      </RequireRole>
    )
  } else {
    content = login
  }

  return (
    <>
      {logoutDialogOpen && (
        <ConfirmDialog
          open={logoutDialogOpen}
          title="Se déconnecter"
          message={logoutDialogMessage || "Vous allez quitter votre espace."}
          confirmLabel="Se déconnecter"
          cancelLabel="Annuler"
          onConfirm={confirmLogout}
          onCancel={() => setLogoutDialogOpen(false)}
        />
      )}
      <ItemDialog
        open={!!itemDialog}
        mode={itemDialog?.mode ?? "create"}
        item={itemDialog?.item}
        categories={categories}
        defaultCategoryId={category}
        onOpenChange={(open) => { if (!open) setItemDialog(null) }}
        onSaved={bump}
      />
      <CategoryDialog
        open={categoryDialogOpen}
        onOpenChange={setCategoryDialogOpen}
        onSaved={bump}
      />
      <TableDialog
        open={!!tableDialogTarget}
        table={tableDialogTarget?.table}
        defaultNumero={tables.reduce((max, entry) => Math.max(max, entry.number), 0) + 1}
        onOpenChange={(open) => { if (!open) setTableDialogTarget(null) }}
        onSaved={bump}
      />
      {reasonAction && (
        <ReasonDialog
          open
          title={reasonAction.title}
          description={reasonAction.description}
          label={reasonAction.label}
          confirmLabel={reasonAction.confirmLabel}
          onOpenChange={(open) => { if (!open) setReasonAction(null) }}
          onConfirm={reasonAction.onConfirm}
        />
      )}
      {confirmAction && (
        <ConfirmActionDialog
          open
          title={confirmAction.title}
          description={confirmAction.description}
          confirmLabel={confirmAction.confirmLabel}
          onOpenChange={(open) => { if (!open) setConfirmAction(null) }}
          onConfirm={confirmAction.onConfirm}
        />
      )}
      {shell(content)}
    </>
  )
}