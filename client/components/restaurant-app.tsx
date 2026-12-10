"use client"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { Link, usePathname, useRouter } from "@/lib/nav"
import { io } from "socket.io-client"
import { Activity, ArrowDownToLine, ArrowLeft, Bell, BookOpen, ChefHat, ChevronDown, CircleDollarSign, ClipboardList, Clock3, Coffee, FileText, LayoutDashboard, LogOut, Menu, Plus, Receipt, Settings, ShieldCheck, ShoppingBag, Sparkles, Table2, Users, UtensilsCrossed, X } from "lucide-react"
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts"
import { api, formatAr, roles, statusInfo, type Category, type Item, type Order, type OrderStatus, type Payment, type Role, type Table, type User } from "@/lib/api"
import { useAuth } from "@/lib/auth-context"
import { toast } from "sonner"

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

const nav = [
  { label: "Tableau de bord", href: "/tableau-de-bord", icon: LayoutDashboard, roles: ["admin"] },
  { label: "Salle", href: "/salle", icon: UtensilsCrossed, roles: ["serveur"] },
  { label: "Cuisine", href: "/cuisine", icon: ChefHat, roles: ["cuisinier"] },
  { label: "Caisse", href: "/caisse", icon: CircleDollarSign, roles: ["caissier"] },
  { label: "Historique", href: "/historique", icon: ClipboardList, roles: ["admin", "caissier"] },
  { label: "Recettes", href: "/recettes", icon: Activity, roles: ["admin", "caissier"] },
  { label: "Carte & plats du jour", href: "/admin/carte", icon: BookOpen, roles: ["admin"] },
  { label: "Tables", href: "/admin/tables", icon: Table2, roles: ["admin"] },
  { label: "Personnel", href: "/admin/personnel", icon: Users, roles: ["admin"] },
  { label: "Journal", href: "/admin/journal", icon: ShieldCheck, roles: ["admin"] },
] as const
const roleName: Record<Role, string> = { admin: "Administrateur", serveur: "Serveur", cuisinier: "Cuisine", caissier: "Caissier" }
export function useLiveRefresh(onRefresh?: () => void) {
  const { user, token } = useAuth()

  const refresh = useCallback(() => {
    onRefresh?.()
  }, [onRefresh])

  useEffect(() => {
    if (typeof window !== "undefined") {
      const publicRoutes = new Set(["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"])
      if (publicRoutes.has(window.location.pathname)) return
    }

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
function Metric({ label, value, hint, icon: Icon, tone = "orange" }: { label: string; value: string; hint: string; icon: typeof Activity; tone?: string }) { return <Panel className="metric"><div className={`metric-icon ${tone}`}><Icon /></div><span className="muted small">{label}</span><strong>{value}</strong><small>{hint}</small></Panel> }
function RequireRole({ children, roles: allowed }: { children: React.ReactNode; roles: Role[] }) {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (loading) return
    if (!user) {
      if (typeof window !== "undefined") router.replace("/connexion")
      return
    }
    if (user.status === "en_attente") {
      if (typeof window !== "undefined") router.replace("/en-attente")
      return
    }
    if (!allowed.includes(user.role)) {
      const next = user.role === "admin" ? "/tableau-de-bord" : user.role === "serveur" ? "/salle" : user.role === "cuisinier" ? "/cuisine" : "/caisse"
      if (typeof window !== "undefined") router.replace(next)
    }
  }, [allowed, loading, router, user])

  if (loading) return <div className="loading">Chargement de votre espace…</div>
  if (!user) return <div className="loading">Chargement de votre espace…</div>
  if (user.status === "en_attente") return null
  if (!allowed.includes(user.role)) return null
  return <>{children}</>
}
export default function RestaurantApp() {
  const path = usePathname(); const router = useRouter(); const { user, token, signIn, signOut, has, loading } = useAuth()
  const [category, setCategory] = useState(1); const [table, setTable] = useState(1); const [basket, setBasket] = useState<{ id: number; qty: number; note: string }[]>([]); const [refresh, setRefresh] = useState(0); const [tab, setTab] = useState("Commandes"); const [discount, setDiscount] = useState(0); const [soundOn, setSoundOn] = useState<boolean>(() => isNotifSoundEnabled()); const [tax, setTax] = useState(0); const [method, setMethod] = useState("Espèces")
  const [items, setItems] = useState<Item[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [tables, setTables] = useState<Table[]>([])
  const [orders, setOrders] = useState<Order[]>([])
  const [payments, setPayments] = useState<Payment[]>([])
  const [users, setUsers] = useState<User[]>([])
  const [audit, setAudit] = useState<Array<{ id: number; date: string; user: string; action: string; detail: string }>>([])
  const [dataLoading, setDataLoading] = useState(true)
  const [revenuePeriod, setRevenuePeriod] = useState<"week" | "month" | "year">("week")
  const [historyFilters, setHistoryFilters] = useState<{ from: string; to: string; table: string; statut: string }>({ from: "", to: "", table: "", statut: "" })
  const [cashBill, setCashBill] = useState<{ tableId: number; tableNumber: number; items: Array<{ id?: number; itemId?: number; quantity: number; unitPrice: number; note?: string; nom?: string; name?: string; total?: number }>; total: number } | null>(null)
  const [historyOrders, setHistoryOrders] = useState<Order[]>([])
  const [historyPayments, setHistoryPayments] = useState<Payment[]>([])
  const [dailyRevenue, setDailyRevenue] = useState<Array<{ day: string; total: number }>>([])
  const [monthlyRevenue, setMonthlyRevenue] = useState<Array<{ month: string; total: number }>>([])
  const [todayRevenue, setTodayRevenue] = useState<number>(0)
  const [receiptDetails, setReceiptDetails] = useState<Payment | null>(null)
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false)
  const [logoutDialogMessage, setLogoutDialogMessage] = useState("")
  const [photoUploadingId, setPhotoUploadingId] = useState<number | null>(null)
  const photoInputRefs = useRef<Record<number, HTMLInputElement | null>>({})

  const bump = useCallback(() => setRefresh((value) => value + 1), [])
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
    if (typeof window !== "undefined") {
      setItems([])
      setCategories([])
      setTables([])
      setOrders([])
      setUsers([])
      setPayments([])
      setAudit([])
      setHistoryOrders([])
      setHistoryPayments([])
      setDailyRevenue([])
      setMonthlyRevenue([])
      setTodayRevenue(0)
      setCashBill(null)
    }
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
    const item = items.find((entry) => entry.id === itemId)
    if (!item) return

    if (typeof window !== "undefined" && !window.confirm(`Supprimer la photo de “${item.name}” ?`)) return

    try {
      await api.menu.deleteImage(itemId)
      bump()
      toast.success("Photo supprimée")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Suppression impossible")
    }
  }, [bump, items])

  const handleCreateMenuItem = useCallback(async () => {
    const name = window.prompt("Nom du plat")?.trim() || ""
    if (!name) return

    const priceRaw = window.prompt("Prix en Ariary") || ""
    const price = Number(priceRaw)
    if (!Number.isFinite(price) || price <= 0) {
      toast.error("Le prix doit être un nombre positif.")
      return
    }

    try {
      const created = await api.menu.create({
        nom: name,
        categorie_id: category,
        prix: price,
        description: "",
        disponible: true,
        image: "item-placeholder.svg",
      })

      const fileInput = document.createElement("input")
      fileInput.type = "file"
      fileInput.accept = "image/jpeg,image/png,image/webp"
      fileInput.onchange = async () => {
        const file = fileInput.files?.[0] ?? null
        if (file) {
          await handlePhotoUpload(created.id, file)
        }
        bump()
      }
      fileInput.click()
      bump()
      toast.success("Article créé")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible de créer l’article")
    }
  }, [bump, category, handlePhotoUpload])

  const handleRenameItem = useCallback(async (itemId: number) => {
    const item = items.find((entry) => entry.id === itemId)
    if (!item) return

    const nextName = window.prompt("Nouveau nom du plat", item.name)?.trim()
    if (!nextName) return

    try {
      await api.menu.update(itemId, { nom: nextName })
      bump()
      toast.success("Nom mis à jour")
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Impossible de renommer")
    }
  }, [bump, items])

  useEffect(() => {
    if (!user || !token || ["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"].includes(path)) {
      setItems([])
      setCategories([])
      setTables([])
      setOrders([])
      setUsers([])
      setPayments([])
      setAudit([])
      setTodayRevenue(0)
      setDailyRevenue([])
      setMonthlyRevenue([])
      setDataLoading(false)
      return
    }

    const isAdmin = user.role === "admin"
    const canViewFinance = user.role === "admin" || user.role === "caissier"

    let active = true
    setDataLoading(true)
    Promise.all([
      api.menu.list(),
      api.categories.list(),
      api.tables.list(),
      api.orders.list(),
      isAdmin ? api.users.list() : Promise.resolve([]),
      canViewFinance ? api.history.payments() : Promise.resolve([]),
      isAdmin ? api.audit.list() : Promise.resolve([]),
      canViewFinance ? api.revenue.today() : Promise.resolve(0),
      canViewFinance ? api.revenue.list({ from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10), to: new Date().toISOString().slice(0, 10) }) : Promise.resolve([]),
      canViewFinance ? api.revenue.monthly(new Date().getFullYear()) : Promise.resolve([]),
    ])
      .then(([menuItems, categoryList, tableList, orderList, userList, paymentList, auditList, todayTotal, revenueDaily, revenueMonthly]) => {
        if (!active) return
        setItems(menuItems)
        setCategories(categoryList)
        setTables(tableList)
        setOrders(orderList)
        setUsers(userList)
        setPayments(paymentList)
        setAudit(auditList)
        setTodayRevenue(todayTotal)
        setDailyRevenue(revenueDaily)
        setMonthlyRevenue(revenueMonthly)
        setDataLoading(false)
      })
      .catch((error) => {
        if (!active) return
        setDataLoading(false)
        toast.error(error instanceof Error ? error.message : "Erreur de chargement des données")
      })

    return () => { active = false }
  }, [path, user, token, refresh])

  useEffect(() => {
    if (!user || !token || ["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"].includes(path) || path !== "/caisse") {
      setCashBill(null)
      return
    }

    void api.bills.forTable(table)
      .then((bill) => setCashBill(bill))
      .catch(() => setCashBill(null))
  }, [path, user, token, table, refresh])

  useEffect(() => {
    if (!user || !token || ["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"].includes(path)) {
      setHistoryOrders([])
      setHistoryPayments([])
      return
    }

    const params: { from?: string; to?: string; date?: string; table?: string; statut?: string } = {}
    if (historyFilters.from) params.from = historyFilters.from
    if (historyFilters.to) params.to = historyFilters.to
    if (historyFilters.table) params.table = historyFilters.table
    if (historyFilters.statut) params.statut = historyFilters.statut

    const canViewHistory = user.role === "admin" || user.role === "caissier"
    if (!canViewHistory) {
      setHistoryOrders([])
      setHistoryPayments([])
      return
    }

    Promise.all([
      api.history.orders(params),
      api.history.payments(params),
    ])
      .then(([ordersResult, paymentsResult]) => {
        setHistoryOrders(ordersResult)
        setHistoryPayments(paymentsResult)
      })
      .catch(() => {
        setHistoryOrders([])
        setHistoryPayments([])
      })
  }, [path, user, token, historyFilters, refresh])

  const visibleOrders = useMemo(() => [...orders].sort((a, b) => Number(a.createdAt) - Number(b.createdAt)), [orders])
  const route = path || "/"
  const title = nav.find(n => n.href === route)?.label || (route === "/reinitialiser" ? "Mot de passe" : route.startsWith("/recu") ? "Reçu de paiement" : "Connexion")
  const openReceipt = (id: number) => router.push(`/recu/${id}`)
  const pushStatus = (o: Order, s: OrderStatus) => {
    void api.orders.update(o.id, s).then(() => {
      bump(); toast.success(`Commande #${o.id} : ${statusInfo[s].label.toLowerCase()}`)
    }).catch((error) => toast.error(error instanceof Error ? error.message : "Impossible de mettre à jour la commande"))
  }
  const roleStart = user?.role === "admin" ? "/tableau-de-bord" : user?.role === "serveur" ? "/salle" : user?.role === "cuisinier" ? "/cuisine" : "/caisse"
  const doSend = () => { if (!basket.length) { toast.error("Ajoutez au moins un article à la commande."); return } void api.orders.create({ tableId: table, waiterId: user?.id || 1, status: "envoyee", lines: basket.map(x => ({ itemId: x.id, quantity: x.qty, note: x.note, unitPrice: items.find(i => i.id === x.id)?.price || 0 })) }).then(() => { setBasket([]); bump(); toast.success("Commande envoyée en cuisine") }).catch((error) => toast.error(error instanceof Error ? error.message : "Impossible d’envoyer la commande")) }
  const sidebar = <><div className="brand"><div className="brand-mark"><UtensilsCrossed /></div><div><b>Vary<span>&</span>Co</b><small>GESTION RESTAURANT</small></div></div><div className="restaurant-label">ESPACE ÉQUIPE</div><nav>{nav.filter(n => user && (n.roles as readonly string[]).includes(user.role)).map(item => <Link key={item.href} href={item.href} className={`nav-link ${route === item.href ? "active" : ""}`}><item.icon /><span>{item.label}</span>{item.label === "Cuisine" && orders.filter(o => ["envoyee", "recue", "en_preparation"].includes(o.status)).length > 0 && <i className="nav-count" />}</Link>)}</nav><div className="sidebar-bottom"><div className="online"><i /> Serveur local actif</div><button className="user-chip" onClick={() => router.push("/reinitialiser")}><div className="avatar">{user?.name.slice(0,1)}</div><span><b>{user?.name}</b><small>{user ? roleName[user.role] : ""}</small></span><ChevronDown /></button><button className="logout" onClick={requestLogout}><LogOut /> Se déconnecter</button></div></>
  const shell = (content: React.ReactNode) => <div className="app-shell"><aside className="sidebar">{sidebar}</aside><main className="main"><header className="topbar"><button className="mobile-menu" aria-label="Ouvrir le menu"><Menu /></button><div><span className="crumb">Vary&Co <span>/</span> {title}</span></div><div className="topbar-right"><span className="date-label">{new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date())}</span><button className="icon-button" aria-label="Notifications"><Bell /><i /></button><div className="avatar small-avatar">{user?.name.slice(0,1)}</div></div></header><div className="content">{content}</div><nav className="mobile-nav">{nav.filter(n => user && (n.roles as readonly string[]).includes(user.role)).slice(0,5).map(n => <Link key={n.href} href={n.href} className={route === n.href ? "active" : ""}><n.icon /><small>{n.label.split(" ")[0]}</small></Link>)}</nav></main></div>
  const heading = (eyebrow: string, headingText: string, desc: string, action?: React.ReactNode) => <div className="page-heading"><div><div className="eyebrow">{eyebrow}</div><h1>{headingText}</h1><p>{desc}</p></div>{action}</div>
  const [registrationSubmitted, setRegistrationSubmitted] = useState(false)
  const [selectedRegistrationRole, setSelectedRegistrationRole] = useState<"serveur" | "caissier" | "cuisinier">("serveur")
  const login = <div className="login-screen"><div className="login-brand"><div className="brand-mark"><UtensilsCrossed /></div><span>Vary<span>&</span>Co</span></div><div className="login-layout"><div className="login-copy"><span className="eyebrow">BONJOUR ET TONGASOA</span><h1>Le service,<br/><em>en toute sérénité.</em></h1><p>Bienvenue chez Vary&Co : chaque commande suit son chemin, de la salle à la caisse.</p><div className="login-decoration"><span>MAHALEO</span><span>•</span><span>MIARAKA</span></div></div><Panel className="login-card"><div className="login-card-top"><span className="eyebrow">ESPACE ÉQUIPE</span><h2>Connexion</h2><p>Entrez vos identifiants pour continuer.</p></div><label>Identifiant<input id="login" placeholder="ex. miora" /></label><label>Mot de passe<input id="password" type="password" placeholder="••••••••" /></label><div className="forgot" onClick={() => router.push("/reinitialiser")}>Mot de passe oublié ?</div><button className="primary-btn full" onClick={() => void signIn((document.getElementById("login") as HTMLInputElement)?.value || "")}>Se connecter <span>→</span></button><div className="signup-note">Pas encore de compte ? <button onClick={() => router.push("/inscription")}>Créer un compte</button></div></Panel></div><footer className="login-footer">© 2026 Vary&Co <span>·</span> Une belle équipe, un service fluide.</footer></div>
  const registration = <div className="login-screen"><div className="login-brand"><div className="brand-mark"><UtensilsCrossed /></div><span>Vary<span>&</span>Co</span></div><div className="login-layout"><div className="login-copy"><span className="eyebrow">REJOIGNEZ L'ÉQUIPE</span><h1>Une place à table,<br/><em>pour chacun.</em></h1><p>Créez votre compte, l'administrateur valide votre accès.</p><div className="login-decoration"><span>MAHALEO</span><span>•</span><span>MIARAKA</span></div></div><Panel className="login-card"><div className="login-card-top"><span className="eyebrow">ESPACE ÉQUIPE</span><h2>Créer un compte</h2><p>Remplissez vos informations pour demander l’accès.</p></div><label>Nom complet<input id="register-name" placeholder="ex. Andry Rakoto" /></label><label>Identifiant<input id="register-login" placeholder="ex. arakoto" /></label><label>Mot de passe<input id="register-password" type="password" placeholder="8 caractères minimum" /></label><label>Confirmer le mot de passe<input id="register-confirm-password" type="password" placeholder="Confirmez votre mot de passe" /></label><div className="role-choice-block"><span className="eyebrow">VOTRE POSTE</span><div className="role-choice-row"><button type="button" className={`role-choice-btn ${selectedRegistrationRole === "serveur" ? "selected" : ""}`} data-role="serveur" onClick={() => setSelectedRegistrationRole("serveur")}>Serveur</button><button type="button" className={`role-choice-btn ${selectedRegistrationRole === "caissier" ? "selected" : ""}`} data-role="caissier" onClick={() => setSelectedRegistrationRole("caissier")}>Caissier</button><button type="button" className={`role-choice-btn ${selectedRegistrationRole === "cuisinier" ? "selected" : ""}`} data-role="cuisinier" onClick={() => setSelectedRegistrationRole("cuisinier")}>Cuisinier</button></div></div><button className="primary-btn full" onClick={() => {
      const name = (document.getElementById("register-name") as HTMLInputElement | null)?.value?.trim() || ""
      const loginValue = (document.getElementById("register-login") as HTMLInputElement | null)?.value?.trim() || ""
      const passwordValue = (document.getElementById("register-password") as HTMLInputElement | null)?.value || ""
      const confirmPasswordValue = (document.getElementById("register-confirm-password") as HTMLInputElement | null)?.value || ""

      if (!name || !loginValue || !passwordValue || !confirmPasswordValue) {
        toast.error("Tous les champs sont requis.")
        return
      }
      if (passwordValue.length < 8) {
        toast.error("Le mot de passe doit contenir au moins 8 caractères.")
        return
      }
      if (passwordValue !== confirmPasswordValue) {
        toast.error("Les mots de passe ne correspondent pas.")
        return
      }
      if (!selectedRegistrationRole || !["serveur", "caissier", "cuisinier"].includes(selectedRegistrationRole)) {
        toast.error("Choisissez votre poste.")
        return
      }

      void api.auth.register(name, loginValue, passwordValue, selectedRegistrationRole)
        .then(() => {
          toast.success("Votre demande a bien été envoyée.")
          setRegistrationSubmitted(true)
        })
        .catch((error) => {
          toast.error(error instanceof Error ? error.message : "Impossible de créer le compte")
        })
    }}>Créer mon compte <span>→</span></button><div className="signup-note">Déjà un compte ? <button onClick={() => router.push("/connexion")}>Se connecter</button></div></Panel></div><footer className="login-footer">© 2026 Vary&Co <span>·</span> Une belle équipe, un service fluide.</footer></div>
  const registrationSuccess = <div className="center-screen"><Panel className="await-card"><div className="await-icon"><Clock3 /></div><span className="eyebrow">DEMANDE ENVOYÉE</span><h1>Demande envoyée</h1><p>Votre compte sera actif dès que l’administrateur l’aura validé. Vous pourrez alors vous connecter.</p><button className="primary-btn" onClick={() => router.push("/connexion")}>Retour à la connexion</button></Panel></div>

  useEffect(() => {
    const publicRoutes = new Set(["/", "/connexion", "/inscription", "/en-attente", "/reinitialiser"])
    if (!user && !publicRoutes.has(route) && !loading && typeof window !== "undefined") {
      router.replace("/connexion")
    }
  }, [loading, route, router, user])

  if (loading) return <div className="loading">Chargement de votre espace…</div>
  if (route === "/connexion" || route === "/") return login
  if (route === "/inscription") return registrationSubmitted ? registrationSuccess : registration
  if (route === "/en-attente") return <div className="center-screen"><Panel className="await-card"><div className="await-icon"><Clock3 /></div><span className="eyebrow">COMPTE EN ATTENTE</span><h1>Un petit instant…</h1><p>Votre demande est bien reçue. Un administrateur doit valider votre compte et vous attribuer un rôle avant votre première connexion.</p><button className="primary-btn" onClick={signOut}>Se déconnecter</button></Panel></div>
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
  const loadingContent = <div className="loading">Chargement des données…</div>
  if (dataLoading) return shell(loadingContent)
  if (!user) {
    return null
  }
  let content: React.ReactNode
  if (route === "/tableau-de-bord") content = <RequireRole roles={["admin"]}>{<>{heading(new Intl.DateTimeFormat('fr-FR',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(new Date()).toUpperCase(), `Bonjour, ${user?.name?.split(' ')[0] || 'Andry'}`, "Voici ce qui se passe au restaurant aujourd’hui.", <button className="outline-btn" onClick={() => toast("Actualisation terminée")}>↻ Actualiser</button>)}<div className="metric-grid"><Metric icon={ShoppingBag} label="Commandes aujourd’hui" value={String(orders.length)} hint="Commandes chargées"/><Metric icon={CircleDollarSign} label="Recette du jour" value={money(payments.filter(p=>p.status==="valide").reduce((a,p)=>a+p.amount,0))} hint="Paiements validés" tone="green"/><Metric icon={Table2} label="Tables occupées" value={`${orders.filter(o=>!["payee","annulee"].includes(o.status)).length} / ${tables.length}`} hint={`${Math.max(tables.length - orders.filter(o=>!["payee","annulee"].includes(o.status)).length, 0)} tables disponibles`} tone="blue"/><Metric icon={Users} label="En attente" value={`${users.filter(u=>u.status==="en_attente").length}`} hint="Demandes à valider" tone="purple"/></div><div className="dashboard-grid"><Panel><div className="panel-heading"><div><h3>Commandes récentes</h3><p>Suivi du service en temps réel</p></div><Link href="/historique">Tout voir →</Link></div><div className="table-wrap"><table><thead><tr><th>COMMANDE</th><th>TABLE</th><th>SERVEUR</th><th>HEURE</th><th>STATUT</th></tr></thead><tbody>{visibleOrders.map(o=><tr key={o.id}><td className="bold">#{o.id}</td><td>Table {o.tableId}</td><td>{users.find(u=>u.id===o.waiterId)?.name || "Serveur"}</td><td>{new Date(o.createdAt).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</td><td><StatusBadge status={o.status}/></td></tr>)}</tbody></table></div></Panel><Panel className="quick-panel"><div className="panel-heading"><div><h3>Accès rapides</h3><p>Gérez votre établissement</p></div><Settings /></div>{nav.filter(n=>(n.roles as readonly string[]).includes("admin") && n.href!=="/tableau-de-bord").slice(0,4).map(n=><Link className="quick-link" href={n.href} key={n.href}><n.icon/><span>{n.label}</span><b>→</b></Link>)}</Panel></div></>}</RequireRole>
  else if (route === "/salle") content = <RequireRole roles={["serveur"]}>{<>{heading("SERVICE EN SALLE", `Bonjour ${user?.name?.split(' ')[0] || ''}`.trim(), "Choisissez une table et composez votre commande.", <span className="live-indicator"><i/> En direct</span>)}<div className="room-layout"><div className="room-main"><Panel><div className="panel-heading"><div><h3>Votre salle</h3><p>{tables.length} tables · sélectionnez pour commander</p></div><div className="legend"><i className="free"/> Libre <i className="busy"/> Occupée</div></div><div className="table-grid">{tables.map(t=>{ const occupied=orders.some(o=>o.tableId===t.id&&!['payee','annulee'].includes(o.status)); return <button key={t.id} onClick={()=>setTable(t.id)} className={`table-tile ${occupied?"occupied":""} ${table===t.id?"selected":""}`}><Table2/><b>Table {t.number}</b><small>{occupied?"Occupée":"Libre"} · {t.seats} places</small></button> })}</div></Panel><Panel><div className="panel-heading"><div><h3>La carte</h3><p>Ajoutez vos articles à la commande · Table {table}</p></div></div><div className="category-tabs">{categories.map(c=><button key={c.id} className={category===c.id?"selected":""} onClick={()=>setCategory(c.id)}>{c.name}</button>)}</div><div className="menu-grid">{items.filter(i=>i.categoryId===category&&i.available).map(i=><article className="menu-item" key={i.id}><div className="menu-photo" style={{backgroundImage:`url(${i.image})`}}>{i.special&&<span className="special-tag"><Sparkles/> Plat du jour</span>}</div><div className="menu-item-info"><div><b>{i.name}</b><small>{i.description}</small></div><strong>{money(i.price)}</strong><button className="add-item" aria-label={`Ajouter ${i.name}`} onClick={()=>setBasket(prev=>prev.some(x=>x.id===i.id)?prev.map(x=>x.id===i.id?{...x,qty:x.qty+1}:x):[...prev,{id:i.id,qty:1,note:""}])}><Plus/></button></div></article>)}</div></Panel></div><aside className="order-sidebar"><Panel className="basket"><div className="panel-heading"><div><h3>Nouvelle commande</h3><p>Table {table}</p></div><span className="basket-count">{basket.reduce((a,b)=>a+b.qty,0)}</span></div>{basket.length?basket.map(x=>{const item=items.find(i=>i.id===x.id)!;return <div className="basket-line" key={x.id}><div className="basket-row"><b>{item.name}</b><strong>{money(item.price*x.qty)}</strong></div><div className="basket-controls"><button onClick={()=>setBasket(v=>v.map(row=>row.id===x.id?{...row,qty:Math.max(1,row.qty-1)}:row))}>−</button><span>{x.qty}</span><button onClick={()=>setBasket(v=>v.map(row=>row.id===x.id?{...row,qty:row.qty+1}:row))}>+</button><input aria-label={`Note pour ${item.name}`} placeholder="Note cuisine…" value={x.note} onChange={e=>setBasket(v=>v.map(row=>row.id===x.id?{...row,note:e.target.value}:row))}/><button className="remove" onClick={()=>setBasket(v=>v.filter(row=>row.id!==x.id))}><X/></button></div></div>}):<div className="empty-state"><ShoppingBag/><b>Votre commande est vide</b><span>Ajoutez des plats depuis la carte.</span></div>}<div className="basket-total"><span>Sous-total</span><b>{money(basket.reduce((a,x)=>a+(items.find(i=>i.id===x.id)?.price||0)*x.qty,0))}</b></div><button className="primary-btn full touch-btn" onClick={doSend}>Envoyer en cuisine <span>→</span></button></Panel><Panel><div className="panel-heading"><div><h3>Prêtes à servir</h3><p>Vos commandes terminées</p></div><span className="basket-count green-count">{visibleOrders.filter(o=>o.status==="pret").length}</span></div>{visibleOrders.filter(o=>o.status==="pret").map(o=><div className="ready-card" key={o.id}><div><b>Table {o.tableId}</b><small>Commande #{o.id}</small></div><button className="small-primary" onClick={()=>pushStatus(o,"servie")}>Servie</button></div>)}</Panel></aside></div></>}</RequireRole>
  else if (route === "/cuisine") content = <RequireRole roles={["cuisinier"]}>{<>{heading("POSTE CUISINE", `Bonjour ${user?.name?.split(' ')[0] || ''}`.trim(), "Les commandes sont classées de la plus ancienne à la plus récente.", <span className="live-indicator"><i/> En direct</span>)}<div className="kitchen-alert"><Bell/><span><b>Nouvelle commande reçue</b><small>La commande la plus récente est affichée depuis la base · Table {orders[0]?.tableId ?? 1}</small></span><button onClick={()=>{ const next = !isNotifSoundEnabled(); setNotifSoundEnabled(next); setSoundOn(next); if (next) playNotifSound(); toast.success(next ? "Son des notifications activé" : "Son des notifications désactivé"); }}>{soundOn ? "Son activé" : "Activer le son"}</button></div><div className="kitchen-board">{["envoyee","recue","en_preparation","pret"].map(st=>{const list=visibleOrders.filter(o=>o.status===st);return <div className="kitchen-column" key={st}><div className="column-title"><span className={`column-dot ${statusInfo[st as OrderStatus].color}`}/><b>{statusInfo[st as OrderStatus].label}</b><span>{list.length}</span></div>{list.map(o=><Panel className="kitchen-card" key={o.id}><div className="kitchen-card-head"><div><b>Table {o.tableId}</b><small>Commande #{o.id} · {users.find(u=>u.id===o.waiterId)?.name || "Serveur"}</small></div><span className="wait-time"><Clock3/> {Math.max(1,Math.floor((Date.now()-o.createdAt)/60000))} min</span></div><OrderLines order={o} items={items} prices={user.role!=="cuisinier"}/>{o.status!=="pret"&&<button className="primary-btn full touch-btn" onClick={()=>pushStatus(o,o.status==="envoyee"?"recue":o.status==="recue"?"en_preparation":"pret")}>{o.status==="envoyee"?"Accuser réception":o.status==="recue"?"En préparation":"Marquer prête"} <span>→</span></button>}</Panel>)}</div>})}</div><Panel className="exhausted-panel"><div><b>Un article est épuisé ?</b><small>Il sera retiré immédiatement de la carte salle.</small></div><select aria-label="Choisir un article épuisé"><option>Choisir un article…</option>{items.map(i=><option key={i.id}>{i.name}</option>)}</select><button className="outline-btn" onClick={()=>{const select=document.querySelector(".exhausted-panel select") as HTMLSelectElement;const name=select?.value;const item=items.find(i=>i.name===name);if(item){void api.menu.updateAvailability(item.id, 0).then(()=>bump()).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"));toast.success(`${name} signalé épuisé`)}}}>Signaler épuisé</button></Panel></>}</RequireRole>
  else if (route === "/caisse") content = <RequireRole roles={["caissier"]}>{<>{heading("ENCAISSEMENT", "La caisse", "Consultez l’addition et enregistrez le paiement.", <span className="cash-total"><small>CAISSE DU JOUR</small><b>{money(payments.filter(p=>p.status==="valide").reduce((a,p)=>a+p.amount,0))}</b></span>)}<div className="cash-layout"><Panel><div className="panel-heading"><div><h3>Tables à encaisser</h3><p>Commandes servies en attente de paiement</p></div></div><div className="cash-table-list">{tables.map(t=>{const sum=orders.filter(o=>o.tableId===t.id&&o.status==="servie").reduce((s,o)=>s+o.lines.reduce((v,l)=>v+l.quantity*l.unitPrice,0),0);return <button key={t.id} className={`cash-table ${table===t.id?"selected":""}`} onClick={()=>setTable(t.id)}><div className="table-number">{String(t.number).padStart(2,"0")}</div><span><b>Table {t.number}</b><small>{sum?"Commande prête à payer":"Aucune addition"}</small></span><strong>{sum?money(sum):"—"}</strong><ChevronDown/></button>})}</div></Panel><Panel className="bill-panel"><div className="panel-heading"><div><span className="eyebrow">ADDITION</span><h3>Table {table}</h3></div><Receipt/></div>{cashBill && cashBill.items.length ? cashBill.items.map((item, index)=><div className="bill-order" key={`${item.itemId ?? item.id ?? index}`}><div className="bill-order-title"><b>{item.name || item.nom || `Article ${index + 1}`}</b><span className="badge-light">{item.quantity} × {money(item.unitPrice)}</span></div><div className="receipt-line"><span>{item.note || ""}</span><b>{money((item.total ?? (item.quantity * item.unitPrice)))}</b></div></div>) : orders.filter(o=>o.tableId===table&&o.status==="servie").map(o=><div key={o.id} className="bill-order"><div className="bill-order-title"><b>Commande #{o.id}</b><StatusBadge status={o.status}/></div><OrderLines order={o} items={items}/></div>)}{!cashBill && orders.filter(o=>o.tableId===table&&o.status==="servie").length===0&&<div className="empty-state"><Receipt/><b>Pas d’addition à encaisser</b><span>Choisissez une table avec une commande servie.</span></div>}<div className="bill-adjust"><label>Remise <select value={discount} onChange={e=>setDiscount(Math.min(10,Number(e.target.value)))}>{[0,5,10].map(n=><option key={n} value={n}>{n} %</option>)}</select></label><label>Taxe (Ar)<input type="number" value={tax} onChange={e=>setTax(Number(e.target.value))}/></label></div><div className="bill-total-row"><span>Sous-total</span><b>{money(cashBill ? cashBill.total : grand)}</b></div><div className="bill-total-row"><span>Remise ({discount} %)</span><b>− {money((cashBill ? cashBill.total : grand) * discount / 100)}</b></div><div className="bill-total-row"><span>Taxe</span><b>{money(tax)}</b></div><div className="grand-total"><span>Total à payer</span><b>{money((cashBill ? cashBill.total : grand) - ((cashBill ? cashBill.total : grand) * discount / 100) + tax)}</b></div><label>Mode de paiement<select value={method} onChange={e=>setMethod(e.target.value)}><option>Espèces</option><option>Mobile money</option><option>Carte</option></select></label><button className="primary-btn full touch-btn" onClick={()=>{const subtotal = cashBill ? cashBill.total : grand; if(!subtotal){toast.error("Aucune commande servie sur cette table");return}void api.bills.create({ tableId: table, mode: method === "Espèces" ? "especes" : method === "Mobile money" ? "mobile_money" : "carte", remise: subtotal * discount / 100, taxe: tax }).then((payment) => { bump(); toast.success("Paiement enregistré"); openReceipt(payment.id) }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Échec du paiement"))}} >Encaisser et éditer le reçu <span>→</span></button></Panel></div></>}</RequireRole>
  else if (route === "/historique") content = <RequireRole roles={["admin","caissier"]}>{<>{heading("VOTRE ACTIVITÉ", "Historique", "Retrouvez toutes les commandes et tous les paiements.", <button className="outline-btn" onClick={()=>{
    const rows = tab === "Commandes" ? historyOrders.map(o => ["Commande #" + o.id, o.tableId, users.find(u=>u.id===o.waiterId)?.name || "Serveur", new Date(o.createdAt).toLocaleDateString("fr-FR"), statusInfo[o.status].label, money(o.lines.reduce((a,l)=>a+l.quantity*l.unitPrice,0))]) : historyPayments.map(p => [p.receipt, `#${p.orderId}`, new Date(p.date).toLocaleDateString("fr-FR"), p.method, money(p.amount), p.status]);
    exportCsv(tab === "Commandes" ? "historique-commandes.csv" : "historique-paiements.csv", [[tab === "Commandes" ? "Commande" : "Reçu", "Table", "Serveur", "Date", "Statut", "Montant"], ...rows]);
    toast.success("Export CSV prêt")
  }}> <ArrowDownToLine/> Exporter</button>)}<Panel><div className="tab-row">{["Commandes","Paiements"].map(x=><button className={tab===x?"selected":""} key={x} onClick={()=>{setTab(x); setHistoryFilters((prev)=>({...prev, statut:""}))}}>{x}</button>)}</div><div className="filters"><input type="date" aria-label="Date de début" value={historyFilters.from} onChange={e=>setHistoryFilters((prev)=>({...prev, from: e.target.value}))}/><input type="date" aria-label="Date de fin" value={historyFilters.to} onChange={e=>setHistoryFilters((prev)=>({...prev, to: e.target.value}))}/><select aria-label="Filtrer par table" value={historyFilters.table} onChange={e=>setHistoryFilters((prev)=>({...prev, table: e.target.value}))}><option value="">Toutes les tables</option>{tables.map(t=><option key={t.id} value={String(t.id)}>Table {t.id}</option>)}</select><select aria-label="Filtrer par statut" value={historyFilters.statut} onChange={e=>setHistoryFilters((prev)=>({...prev, statut: e.target.value}))}><option value="">Tous les statuts</option>{tab === "Commandes" ? Object.entries(statusInfo).map(([code, s]) => <option key={code} value={code}>{s.label}</option>) : [["valide","Validé"],["annule","Annulé"]].map(([code, label]) => <option key={code} value={code}>{label}</option>)}</select></div><div className="table-wrap"><table><thead><tr>{tab==="Commandes"?<><th>COMMANDE</th><th>TABLE</th><th>SERVEUR</th><th>HEURE</th><th>STATUT</th><th>TOTAL</th><th/></>:<><th>REÇU</th><th>COMMANDE</th><th>DATE</th><th>MODE</th><th>MONTANT</th><th>STATUT</th></>}</tr></thead><tbody>{tab==="Commandes"?(historyOrders.length ? historyOrders.map(o=><tr key={o.id}><td className="bold">#{o.id}</td><td>Table {o.tableId}</td><td>{users.find(u=>u.id===o.waiterId)?.name || "Serveur"}</td><td>{new Date(o.createdAt).toLocaleTimeString("fr-FR",{hour:"2-digit",minute:"2-digit"})}</td><td><StatusBadge status={o.status}/></td><td>{money(o.lines.reduce((a,l)=>a+l.quantity*l.unitPrice,0))}</td><td>{has("admin")&&o.status!=="annulee"&&o.status!=="payee"&&<button className="text-action" onClick={()=>{const reason=prompt("Motif obligatoire de l’annulation :");if(reason?.trim()){void api.orders.cancel(o.id, reason).then(()=>{bump(); toast.success("Commande annulée et journalisée")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Erreur d’annulation"))}}}>Annuler</button>}</td></tr>) : <tr><td colSpan={7}>Aucune commande trouvée.</td></tr>):(historyPayments.length ? historyPayments.map(p=><tr key={p.id}><td className="bold">{p.receipt}</td><td>#{p.orderId}</td><td>{new Date(p.date).toLocaleString("fr-FR")}</td><td>{p.method}</td><td>{money(p.amount)}</td><td><span className={`status ${p.status==="valide"?"status-green":"status-red"}`}><i/>{p.status}</span>{has("admin")&&p.status==="valide"&&<button className="text-action" onClick={()=>{const reason=prompt("Motif d’annulation du paiement :");if(reason?.trim()){void api.bills.cancel(p.id, reason).then(()=>{bump(); toast.success("Paiement marqué annulé")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Échec de l’annulation"))}}}>Annuler</button>}</td></tr>) : <tr><td colSpan={6}>Aucun paiement trouvé.</td></tr>)}</tbody></table></div></Panel></>}</RequireRole>
  else if (route === "/recettes") { const valid = validPayments; const total = validPaymentsTotal; const chart = revenueChartData.length ? revenueChartData : [{day:"Aucune donnée", value:0}]; content=<RequireRole roles={["admin","caissier"]}>{<>{heading("SUIVI FINANCIER", "Recettes", "Les revenus sont calculés uniquement sur les paiements valides.", <select aria-label="Période" value={revenuePeriod} onChange={e=>setRevenuePeriod(e.target.value as "week" | "month" | "year")}><option value="week">Cette semaine</option><option value="month">Ce mois</option><option value="year">Cette année</option></select>)}<div className="metric-grid four"><Metric icon={CircleDollarSign} label="Aujourd’hui" value={money(todayRevenue)} hint="Paiements confirmés" tone="green"/><Metric icon={Activity} label="Ce mois" value={money(monthlyRevenue.reduce((sum, row) => sum + row.total, 0))} hint="Depuis le 1er du mois"/><Metric icon={Receipt} label="Paiements" value={`${valid.length}`} hint="Transactions valides" tone="blue"/><Metric icon={ShoppingBag} label="Ticket moyen" value={money(valid.length ? validPaymentsAverage : 0)} hint="Par encaissement" tone="purple"/></div><div className="dashboard-grid"><Panel className="chart-panel"><div className="panel-heading"><div><h3>Évolution des recettes</h3><p>Revenus journaliers · en Ariary</p></div></div><div className="chart"><ResponsiveContainer width="100%" height="100%"><BarChart data={chart} margin={{top:10,right:10,left:0,bottom:0}}><CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee9e2"/><XAxis dataKey="day" axisLine={false} tickLine={false}/><YAxis axisLine={false} tickLine={false} tickFormatter={v=>`${Math.round(v/1000)}k`} width={42}/><Tooltip formatter={(v)=>money(Number(v))}/><Bar dataKey="value" fill="#bd5d3d" radius={[6,6,0,0]} maxBarSize={42}/></BarChart></ResponsiveContainer></div></Panel><Panel><div className="panel-heading"><div><h3>Détail des paiements</h3><p>Par mode de règlement</p></div></div>{renderRevenueByMode.length ? renderRevenueByMode.map(m=><div className="payment-mode" key={m.mode}><span>{m.mode}</span><b>{money(m.total)}</b></div>) : <div className="empty-state"><Receipt/><b>Aucun paiement validé</b></div>}</Panel></div><Panel><div className="panel-heading"><div><h3>Paiements récents</h3><p>Historique validé de la période</p></div><button className="outline-btn" onClick={()=>{const csvRows = [ ["Reçu","Date","Mode","Montant","Statut"], ...valid.map(p => [p.receipt, new Date(p.date).toLocaleString("fr-FR"), p.method, p.amount, p.status]) ]; exportCsv("recettes.csv", csvRows); toast.success("Export CSV prêt"); }}><ArrowDownToLine/> Exporter CSV</button></div><div className="table-wrap"><table><thead><tr><th>REÇU</th><th>DATE</th><th>MODE</th><th>MONTANT</th><th>STATUT</th></tr></thead><tbody>{valid.map(p=><tr key={p.id}><td className="bold">{p.receipt}</td><td>{new Date(p.date).toLocaleString("fr-FR")}</td><td>{p.method}</td><td>{money(p.amount)}</td><td><StatusBadge status="payee"/></td></tr>)}</tbody></table></div></Panel></>}</RequireRole> }
  else if (route === "/admin/carte") content=<RequireRole roles={["admin"]}>{<>{heading("CONFIGURATION", "Carte & plats du jour", "Gérez les catégories, les prix et les disponibilités.", <button className="primary-btn" onClick={() => { const name = prompt("Nom du nouvel article"); const price = Number(prompt("Prix en Ariary")); if (name && price) { void api.menu.create({ nom: name, categorie_id: category, prix: price, description: "", disponible: true, image: "item-placeholder.svg" }).then(() => { bump(); toast.success("Article ajouté") }).catch((error: unknown) => toast.error(error instanceof Error ? error.message : "Ajout impossible")) } }}><Plus/> Nouvel article</button>)}<div className="admin-menu-layout"><Panel><div className="panel-heading"><div><h3>Catégories</h3><p>Organisation de votre carte</p></div><button className="icon-button" onClick={()=>{const name=prompt("Nom de la catégorie");if(name){void api.categories.create({ nom: name }).then(()=>{bump(); toast.success("Catégorie ajoutée")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Ajout impossible"))}}}><Plus/> Nouvelle catégorie</button></div>{categories.map(c=><button className={`category-manage ${category===c.id?"selected":""}`} key={c.id} onClick={()=>setCategory(c.id)}>{c.name}<ChevronDown/></button>)}</Panel><Panel><div className="panel-heading"><div><h3>Articles du menu</h3><p>{items.filter(i=>i.categoryId===category).length} articles · prix en Ariary</p></div></div>{items.filter(i=>i.categoryId===category).map(i=><div className="manage-item" key={i.id}><img data-item-id={i.id} src={i.image} alt="" /><div className="manage-name"><b>{i.name}{i.special&&<span className="special-tag inline">Plat du jour</span>}</b><small>{i.description||"Sans description"}</small></div><b>{money(i.price)}</b><div className="manage-actions" style={{ display: "flex", alignItems: "center", gap: 8 }}><button className="text-action" type="button" onClick={() => void handleRenameItem(i.id)} aria-label={`Renommer ${i.name}`}>Renommer</button><input ref={(element) => { photoInputRefs.current[i.id] = element; }} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(event) => { const file = event.target.files?.[0] ?? null; void handlePhotoUpload(i.id, file); event.target.value = ""; }} /><button className="text-action" type="button" onClick={() => photoInputRefs.current[i.id]?.click()} aria-label={`Changer la photo de ${i.name}`}>{photoUploadingId === i.id ? "Téléchargement…" : "Photo"}</button>{i.image && !String(i.image).includes("item-placeholder.svg") && <button className="text-action danger" type="button" onClick={() => void handlePhotoDelete(i.id)}>Supprimer</button>}</div><button className={`availability ${i.available?"on":"off"}`} onClick={()=>{void api.menu.updateAvailability(i.id, !i.available ? 1 : 0).then(()=>{bump(); toast.success(i.available ? "Article disponible" : "Article épuisé")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))}}>{i.available?"Disponible":"Épuisé"}</button></div>)}</Panel></div></>}</RequireRole>
  else if (route === "/admin/tables") content=<RequireRole roles={["admin"]}>{<>{heading("CONFIGURATION", "Tables", "Configurez votre plan de salle.", <button className="primary-btn" onClick={()=>{void api.tables.create({ numero: tables.length + 1, capacite: 4, etat: "libre" }).then(()=>{bump(); toast.success("Table ajoutée")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Ajout impossible"))}}><Plus/> Ajouter une table</button>)}<Panel><div className="table-wrap"><table><thead><tr><th>TABLE</th><th>CAPACITÉ</th><th>ÉTAT</th><th>ACTIONS</th></tr></thead><tbody>{tables.map(t=><tr key={t.id}><td className="bold">Table {t.number}</td><td>{t.seats} couverts</td><td><span className={`status ${orders.some(o=>o.tableId===t.id&&!['payee','annulee'].includes(o.status))?"status-amber":"status-green"}`}><i/>{orders.some(o=>o.tableId===t.id&&!['payee','annulee'].includes(o.status))?"Occupée":"Libre"}</span></td><td><button className="text-action" onClick={()=>{const n=Number(prompt("Nombre de places",String(t.seats)));if(n){void api.tables.update(t.id,{ capacite: n }).then(()=>{bump()}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))}}}>Modifier</button><button className="text-action danger" onClick={()=>{if(confirm("Supprimer cette table ?")){void api.tables.remove(t.id).then(()=>{bump()}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Suppression impossible"))}}}>Supprimer</button></td></tr>)}</tbody></table></div></Panel></>}</RequireRole>
  else if (route === "/admin/personnel") content=<RequireRole roles={["admin"]}>{<>{heading("ÉQUIPE", "Personnel", "Validez les accès et gérez les rôles de votre équipe.", <button className="primary-btn" onClick={()=>toast("Les nouvelles inscriptions apparaîtront ici.")}><Plus/> Ajouter un compte</button>)}<div className="pending-banner"><div className="pending-icon"><Clock3/></div><div><b>{users.filter(u=>u.status==="en_attente").length} demande en attente</b><small>Attribuez un rôle pour activer ce compte.</small></div></div><Panel><div className="table-wrap"><table><thead><tr><th>MEMBRE</th><th>IDENTIFIANT</th><th>RÔLE</th><th>STATUT</th><th>ACTIONS</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td className="bold"><div className="member-cell"><span className="avatar">{u.name.slice(0,1)}</span><span className="member-info"><b>{u.name}</b><span className={`presence ${u.online?"on":"off"}`}><i/>{u.online?"En ligne":"Hors ligne"}</span></span></div></td><td>{u.login}</td><td>{u.role?roleName[u.role]:(u.roleDemande?`${roleName[u.roleDemande]} (demandé)`:"À attribuer")}</td><td><span className={`status ${u.status==="actif"?"status-green":u.status==="en_attente"?"status-amber":"status-slate"}`}><i/>{u.status==="actif"?"Actif":u.status==="en_attente"?"En attente":"Inactif"}</span></td><td>{u.status==="en_attente"?<> <select aria-label={`Rôle ${u.name}`} id={`role-${u.id}`} defaultValue={u.roleDemande ?? "serveur"}>{roles.filter(r=>r.id!=="admin").map(r=><option key={r.id} value={r.id}>{r.label}</option>)}</select> <button className="text-action" onClick={()=>{const val=(document.getElementById(`role-${u.id}`) as HTMLSelectElement).value as Role;void api.users.validate(u.id, val).then(()=>{bump(); toast.success("Compte validé")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Validation impossible"))}}>Valider</button> </>:<> <button className="text-action" onClick={()=>{void api.users.update(u.id, { status: u.status==="actif"?"inactif":"actif" }).then(()=>{bump(); toast.success("Statut mis à jour")}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Mise à jour impossible"))}}>{u.status==="actif"?"Désactiver":"Activer"}</button> <button className="text-action" onClick={()=>toast("Un lien de réinitialisation sera envoyé.")}>Réinit. mot de passe</button> <button className="text-action danger" onClick={()=>{if(confirm("Supprimer ce compte ?")){void api.users.remove(u.id).then(()=>{bump()}).catch((error: unknown)=>toast.error(error instanceof Error ? error.message : "Suppression impossible"))}}}>Supprimer</button> </>}</td></tr>)}</tbody></table></div></Panel></>}</RequireRole>
  else if (route === "/admin/journal") content=<RequireRole roles={["admin"]}>{<>{heading("TRAÇABILITÉ", "Journal d’audit", "Les actions sensibles sont conservées et consultables ici.")}<Panel><div className="panel-heading"><div><h3>Dernières activités</h3><p>300 dernières actions · non modifiables</p></div><span className="status status-slate"><i/>{audit.length} entrées</span></div><div className="table-wrap"><table><thead><tr><th>DATE & HEURE</th><th>UTILISATEUR</th><th>ACTION</th><th>DÉTAIL</th></tr></thead><tbody>{audit.slice(0,300).map(a=><tr key={a.id}><td className="audit-date-cell">{new Date(a.date).toLocaleString("fr-FR")}</td><td className="bold">{a.user}</td><td className="audit-action-cell">{a.action}</td><td className="audit-detail-cell">{a.detail}</td></tr>)}</tbody></table></div></Panel></>}</RequireRole>
  else if (route.startsWith("/recu/")) {
    const paymentId = Number(route.split("/recu/")[1])
    const payment = [...payments, ...historyPayments].find((entry) => entry.id === paymentId) ?? null
    const order = payment ? ([...orders, ...historyOrders].find((entry) => entry.id === payment.orderId) ?? null) : null
    const serveur = order ? (users.find((entry) => entry.id === order.waiterId)?.name || "?") : "?"
    const tableNum = payment?.tableId ?? order?.tableId ?? table
    const lines = order?.lines?.length
      ? order.lines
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
                const name = item?.name || (line as any).name || `Article ${index + 1}`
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
      {shell(content)}
    </>
  )
}