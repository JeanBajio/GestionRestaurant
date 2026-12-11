export type Role = "admin" | "serveur" | "cuisinier" | "caissier"
export type RequestedRole = "serveur" | "cuisinier" | "caissier"
export type OrderStatus = "envoyee" | "recue" | "en_preparation" | "pret" | "servie" | "payee" | "annulee"
export type AccountStatus = "en_attente" | "actif" | "inactif"

export type User = { id: number; name: string; login: string; email?: string | null; role: Role; status: AccountStatus; roleDemande?: RequestedRole | null; online?: boolean; createdAt?: number | null }
export type Category = { id: number; name: string }
export type Item = { id: number; name: string; price: number; categoryId: number; description: string; available: boolean; image: string; special?: boolean }
export type Line = { itemId: number; quantity: number; note: string; unitPrice: number; name?: string }
export type Order = { id: number; tableId: number; waiterId: number; status: OrderStatus; lines: Line[]; createdAt: number; note?: string }
export type Payment = { id: number; orderId: number; tableId?: number; amount: number; subtotal?: number; discount: number; tax: number; method: string; date: string; receipt: string; status: "valide" | "annule"; items?: Line[] }
export type Table = { id: number; number: number; seats: number }
export type AuditEntry = { id: number; date: string; user: string; action: string; detail: string }

export const FALLBACK_IMAGE = "/item-placeholder.svg"

export const formatAr = (value: number) => `${new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(value)} Ar`

export const roles = [
  { id: "admin", label: "Administrateur" },
  { id: "serveur", label: "Serveur" },
  { id: "cuisinier", label: "Cuisine" },
  { id: "caissier", label: "Caissier" },
] as const

export const statusInfo: Record<OrderStatus, { label: string; color: string }> = {
  envoyee: { label: "Envoyée", color: "amber" },
  recue: { label: "Reçue", color: "blue" },
  en_preparation: { label: "En préparation", color: "orange" },
  pret: { label: "Prête", color: "green" },
  servie: { label: "Servie", color: "slate" },
  payee: { label: "Payée", color: "green" },
  annulee: { label: "Annulée", color: "red" },
}

const rawApiUrl = (typeof import.meta !== "undefined" ? (import.meta as any).env?.VITE_API_URL : undefined) ?? "http://localhost:5000/api"
const API_BASE_URL = rawApiUrl.replace(/\/$/, "")

export const imageUrl = (image?: string | null, version?: number | string): string => {
  if (!image || typeof image !== "string" || !image.trim()) return FALLBACK_IMAGE

  const cleanImage = image.trim().replace(/^\/+/, "")
  const normalizedValue = cleanImage.includes("/uploads/") ? cleanImage.replace(/^.*\/uploads\//, "") : cleanImage
  const basename = normalizedValue.split("/").pop() ?? normalizedValue

  if (basename === "item-placeholder.svg" || basename === "placeholder.svg" || basename === "") {
    return FALLBACK_IMAGE
  }

  const suffix = version !== undefined && version !== null && version !== "" ? `?v=${encodeURIComponent(String(version))}` : ""
  return `/uploads/items/${normalizedValue}${suffix}`
}

const safeString = (value: any, fallback = "") => (value == null ? fallback : String(value))
const normalizeBoolean = (value: any, fallback = true) => {
  if (value === undefined || value === null) return fallback
  if (typeof value === "boolean") return value
  if (typeof value === "number") return value === 1
  const text = String(value).toLowerCase()
  return !(text === "0" || text === "false" || text === "non" || text === "no")
}

const showErrorToast = (message: string) => {
  if (typeof window !== "undefined") {
    import("sonner").then(({ toast }) => toast.error(message)).catch(() => undefined)
  }
}

// Session par onglet (sessionStorage) pour éviter qu'un compte connecté dans un autre onglet
// écrase la session en cours. On migre l'ancien localStorage une seule fois.
const AUTH_TOKEN_KEY = "auth_token"
const AUTH_USER_KEY = "auth_user"

export const authStorage = {
  getToken(): string | null {
    if (typeof window === "undefined") return null
    const sessionToken = sessionStorage.getItem(AUTH_TOKEN_KEY)
    if (sessionToken) return sessionToken
    const legacy = localStorage.getItem(AUTH_TOKEN_KEY)
    if (legacy) {
      sessionStorage.setItem(AUTH_TOKEN_KEY, legacy)
      const legacyUser = localStorage.getItem(AUTH_USER_KEY)
      if (legacyUser) sessionStorage.setItem(AUTH_USER_KEY, legacyUser)
      localStorage.removeItem(AUTH_TOKEN_KEY)
      localStorage.removeItem(AUTH_USER_KEY)
      return legacy
    }
    return null
  },
  getUserRaw(): string | null {
    if (typeof window === "undefined") return null
    return sessionStorage.getItem(AUTH_USER_KEY) ?? localStorage.getItem(AUTH_USER_KEY)
  },
  set(token: string, user: unknown) {
    if (typeof window === "undefined") return
    sessionStorage.setItem(AUTH_TOKEN_KEY, token)
    sessionStorage.setItem(AUTH_USER_KEY, JSON.stringify(user))
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
  },
  clear() {
    if (typeof window === "undefined") return
    sessionStorage.removeItem(AUTH_TOKEN_KEY)
    sessionStorage.removeItem(AUTH_USER_KEY)
    localStorage.removeItem(AUTH_TOKEN_KEY)
    localStorage.removeItem(AUTH_USER_KEY)
  },
}

/** Erreur HTTP typée : permet de distinguer 401/403 des erreurs métier. */
export class ApiError extends Error {
  status: number
  code?: string

  constructor(message: string, status: number, code?: string) {
    super(message)
    this.name = "ApiError"
    this.status = status
    this.code = code
  }
}

type UnauthorizedPayload = { status: number; message: string; path: string }
type UnauthorizedListener = (payload: UnauthorizedPayload) => void

const unauthorizedListeners = new Set<UnauthorizedListener>()

/**
 * Bus d'événements d'authentification.
 *
 * L'AuthProvider s'abonne pour nettoyer la session, le cache React Query et
 * rediriger en douceur, sans rechargement complet de la page. Si aucun
 * abonné n'est présent (par exemple avant le montage du provider), on retombe
 * sur une redirection dure.
 */
export const authEvents = {
  onUnauthorized(listener: UnauthorizedListener) {
    unauthorizedListeners.add(listener)
    return () => {
      unauthorizedListeners.delete(listener)
    }
  },
  emitUnauthorized(payload: UnauthorizedPayload) {
    if (unauthorizedListeners.size === 0) {
      authStorage.clear()
      if (typeof window !== "undefined") {
        const current = `${window.location.pathname}${window.location.search}`
        const next = current && !current.startsWith("/connexion") ? `?next=${encodeURIComponent(current)}` : ""
        window.location.replace(`/connexion${next}`)
      }
      return
    }
    unauthorizedListeners.forEach((listener) => {
      try {
        listener(payload)
      } catch {
        /* un abonné défaillant ne doit pas bloquer les autres */
      }
    })
  },
}

async function request<T>(path: string, init: RequestInit = {}, options: { requireAuth?: boolean; logoutOn401?: boolean; silentError?: boolean } = {}): Promise<T> {
  const { requireAuth = true, logoutOn401 = true, silentError = false } = options
  const headers = new Headers(init.headers || {})
  const token = authStorage.getToken()

  if (requireAuth && token) {
    headers.set("Authorization", `Bearer ${token}`)
  }

  if (!(init.body instanceof FormData)) {
    headers.set("Content-Type", "application/json")
  }

  let response: Response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
      credentials: "include",
    })
  } catch {
    throw new ApiError("Serveur injoignable. Vérifiez votre connexion.", 0, "network")
  }

  const isJson = response.headers.get("content-type")?.includes("application/json") ?? false
  const payload = isJson ? await response.json().catch(() => null) : await response.text().catch(() => "")

  if (!response.ok) {
    const message =
      typeof payload === "string"
        ? payload
        : payload?.message || payload?.error || "Une erreur est survenue"
    const code = typeof payload === "object" && payload ? payload?.code : undefined

    if (response.status === 401 && logoutOn401) {
      // La session est perdue : on prévient le provider qui vide l'état local,
      // le cache et redirige vers la connexion. Pas de toast ici pour éviter
      // les doublons ; le provider affiche un message unique.
      authEvents.emitUnauthorized({ status: 401, message, path })
      throw new ApiError(message || "Session expirée", 401, code || "unauthorized")
    }

    if (!silentError) showErrorToast(message)
    throw new ApiError(message, response.status, code)
  }

  return (payload ?? null) as T
}

const toCategory = (raw: any): Category => ({
  id: Number(raw?.id ?? raw?.categorie_id ?? 0),
  name: safeString(raw?.nom ?? raw?.name ?? "Catégorie"),
})

const toTable = (raw: any): Table => ({
  id: Number(raw?.id ?? raw?.table_id ?? 0),
  number: Number(raw?.numero ?? raw?.number ?? raw?.table_number ?? 1),
  seats: Number(raw?.capacite ?? raw?.seats ?? raw?.places ?? 0),
})

const toUser = (raw: any): User => ({
  id: Number(raw?.id ?? raw?.user_id ?? 0),
  name: safeString(raw?.nom ?? raw?.name ?? raw?.login ?? "Utilisateur"),
  login: safeString(raw?.login ?? ""),
  email: raw?.email ? safeString(raw.email) : null,
  role: (raw?.role ?? "serveur") as Role,
  status: (raw?.statut_compte ?? raw?.status ?? "actif") as AccountStatus,
  roleDemande: (raw?.role_demande ?? raw?.requestedRole ?? null) as RequestedRole | null,
  online: Boolean(raw?.en_ligne ?? raw?.online ?? false),
  createdAt: raw?.cree_le ? new Date(raw.cree_le).getTime() : (raw?.createdAt ?? null),
})

const toItem = (raw: any): Item => {
  const imageName = raw?.image || raw?.image_url || raw?.filename || ""
  return {
    id: Number(raw?.id ?? raw?.item_id ?? 0),
    name: safeString(raw?.nom ?? raw?.name ?? "Article"),
    price: Number(raw?.prix ?? raw?.price ?? raw?.montant ?? 0),
    categoryId: Number(raw?.categorie_id ?? raw?.categoryId ?? raw?.categorie_id ?? 0),
    description: safeString(raw?.description ?? raw?.description_article ?? ""),
    available: normalizeBoolean(raw?.disponible ?? raw?.available, true),
    image: imageUrl(imageName),
    special: Boolean(raw?.plat_du_jour ?? raw?.special ?? false),
  }
}

const normalizeOrderStatus = (value: string | undefined): OrderStatus => {
  const safe = String(value ?? "envoyee")
  return ["envoyee", "recue", "en_preparation", "pret", "servie", "payee", "annulee"].includes(safe)
    ? (safe as OrderStatus)
    : "envoyee"
}

const toLine = (raw: any): Line => ({
  itemId: Number(raw?.item_id ?? raw?.itemId ?? 0),
  quantity: Number(raw?.quantite ?? raw?.quantity ?? 1),
  note: safeString(raw?.remarque ?? raw?.note ?? ""),
  unitPrice: Number(raw?.prix_unitaire ?? raw?.unitPrice ?? raw?.price ?? 0),
  name: safeString(raw?.nom ?? raw?.name ?? "") || undefined,
})

const toOrder = (raw: any): Order => ({
  id: Number(raw?.id ?? raw?.order_id ?? 0),
  tableId: Number(raw?.table_id ?? raw?.tableId ?? 0),
  waiterId: Number(raw?.serveur_id ?? raw?.waiterId ?? raw?.serveurId ?? 0),
  status: normalizeOrderStatus(raw?.statut ?? raw?.status),
  lines: Array.isArray(raw?.lines)
    ? raw.lines.map(toLine)
    : Array.isArray(raw?.items)
      ? raw.items.map(toLine)
      : Array.isArray(raw?.order_items)
        ? raw.order_items.map(toLine)
        : [],
  createdAt: Number(raw?.cree_le ? new Date(raw.cree_le).getTime() : raw?.createdAt ?? Date.now()),
  note: safeString(raw?.remarque ?? raw?.note ?? "") || undefined,
})

const toPayment = (raw: any): Payment => {
  const methodMap: Record<string, string> = {
    especes: "Espèces",
    mobile_money: "Mobile money",
    mobile: "Mobile money",
    carte: "Carte",
    card: "Carte",
  }
  const subtotal = Number(raw?.montant_sous_total ?? raw?.subtotal ?? 0)
  const discount = Number(raw?.remise ?? raw?.discount ?? 0)
  const tax = Number(raw?.taxe ?? raw?.tax ?? 0)
  const amount = Number(raw?.montant_total ?? raw?.amount ?? raw?.total ?? (subtotal - discount + tax))
  return {
    id: Number(raw?.id ?? raw?.payment_id ?? 0),
    orderId: Number(raw?.order_id ?? raw?.orderId ?? raw?.commande_id ?? 0),
    tableId: raw?.table_id != null ? Number(raw.table_id) : (raw?.tableId != null ? Number(raw.tableId) : undefined),
    amount,
    subtotal: subtotal || Math.max(0, amount - tax + discount),
    discount,
    tax,
    method: methodMap[String(raw?.mode ?? raw?.method ?? "")] || safeString(raw?.mode ?? raw?.method ?? "Espèces"),
    date: safeString(raw?.paye_le ?? raw?.date ?? raw?.createdAt ?? new Date().toISOString()),
    receipt: safeString(raw?.numero_recu ?? raw?.receipt ?? `REC-${Date.now()}`),
    status: raw?.statut === "annule" ? "annule" : "valide",
    items: Array.isArray(raw?.items) ? raw.items.map(toLine) : undefined,
  }
}

const toAuditEntry = (raw: any): AuditEntry => ({
  id: Number(raw?.id ?? raw?.audit_id ?? 0),
  date: safeString(raw?.cree_le ?? raw?.date ?? new Date().toISOString()),
  user: safeString(raw?.user ?? raw?.nom ?? raw?.login ?? "Système"),
  action: safeString(raw?.action ?? raw?.type ?? "Action"),
  detail: safeString(raw?.detail ?? raw?.description ?? ""),
})

const normalizeItemList = (payload: any): Item[] => {
  if (Array.isArray(payload)) return payload.map(toItem)
  if (Array.isArray(payload?.items)) return payload.items.map(toItem)
  if (Array.isArray(payload?.data)) return payload.data.map(toItem)
  return []
}

const buildQuery = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value))
    }
  })
  const query = search.toString()
  return query ? `?${query}` : ""
}

const toModeLabel = (value: string | undefined) => {
  const normalized = String(value ?? "").toLowerCase()
  if (normalized === "especes" || normalized === "cash") return "Espèces"
  if (normalized === "mobile_money" || normalized === "mobile") return "Mobile money"
  if (normalized === "carte" || normalized === "card") return "Carte"
  return safeString(value, "Espèces")
}

export const api = {
  auth: {
    me: async () => {
      const response = await request<{ user: any }>('/auth/me', {}, { requireAuth: true, logoutOn401: false, silentError: true })
      return { user: toUser(response.user) }
    },
    deleteAccount: async () => {
      return request<{ message: string }>('/auth/me', { method: 'DELETE' }, { requireAuth: true, logoutOn401: false, silentError: true })
    },
    login: async (email: string, password: string) => {
      const response = await request<{ token: string; user: any }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, mot_de_passe: password }),
      }, { requireAuth: false, logoutOn401: false, silentError: true })
      return { token: response.token, user: toUser(response.user) }
    },
    register: async (name: string, email: string, password: string, roleDemande: RequestedRole) => {
      const response = await request<{ message: string; user: any }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify({ nom: name, email, mot_de_passe: password, role_demande: roleDemande }),
      }, { requireAuth: false, logoutOn401: false, silentError: true })
      return { message: response.message, user: toUser(response.user) }
    },
    googleLogin: async (credential: string) => {
      const response = await request<{ token: string; user: any }>('/auth/google/login', {
        method: 'POST',
        body: JSON.stringify({ credential }),
      }, { requireAuth: false, logoutOn401: false, silentError: true })
      return { token: response.token, user: toUser(response.user) }
    },
    googleRegister: async (credential: string, roleDemande: RequestedRole) => {
      const response = await request<{ message: string; user: any }>('/auth/google/register', {
        method: 'POST',
        body: JSON.stringify({ credential, role_demande: roleDemande }),
      }, { requireAuth: false, logoutOn401: false, silentError: true })
      return { message: response.message, user: toUser(response.user) }
    },
    changePassword: async (oldPassword: string, newPassword: string) => {
      const response = await request<{ message: string }>('/auth/password', {
        method: 'PATCH',
        body: JSON.stringify({ ancien_mot_de_passe: oldPassword, nouveau_mot_de_passe: newPassword }),
      }, { logoutOn401: false })
      return response
    },
  },

  tables: {
    list: async () => {
      const rows = await request<any[]>('/tables')
      return rows.map(toTable)
    },
    create: async (payload: Partial<Table> & { numero?: number; capacite?: number; etat?: string }) => {
      const result = await request<any>('/tables', {
        method: 'POST',
        body: JSON.stringify({ numero: payload.numero ?? 1, capacite: payload.capacite ?? 4, etat: payload.etat ?? 'libre' }),
      })
      return toTable(result)
    },
    update: async (id: number, payload: Partial<Table> & { numero?: number; capacite?: number; etat?: string }) => {
      const body: Record<string, any> = {}
      if (payload.numero !== undefined) body.numero = payload.numero
      if (payload.capacite !== undefined) body.capacite = payload.capacite
      if (payload.etat !== undefined) body.etat = payload.etat
      const result = await request<any>(`/tables/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      return toTable(result)
    },
    remove: async (id: number) => {
      await request(`/tables/${id}`, { method: 'DELETE' })
      return true
    },
  },

  categories: {
    list: async () => {
      const rows = await request<any[]>('/categories')
      return rows.map(toCategory)
    },
    create: async (payload: { nom: string }) => {
      const result = await request<any>('/categories', {
        method: 'POST',
        body: JSON.stringify({ nom: payload.nom }),
      })
      return toCategory(result)
    },
    update: async (id: number, payload: { nom?: string }) => {
      const result = await request<any>(`/categories/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      })
      return toCategory(result)
    },
    remove: async (id: number) => {
      await request(`/categories/${id}`, { method: 'DELETE' })
      return true
    },
  },

  menu: {
    list: async () => {
      const rows = await request<any[]>('/menu/items')
      return rows.map(toItem)
    },
    create: async (payload: { nom: string; categorie_id: number; prix: number; description?: string; disponible?: boolean | number; image?: string | null }) => {
      const result = await request<any>('/menu/items', {
        method: 'POST',
        body: JSON.stringify({ nom: payload.nom, categorie_id: payload.categorie_id, prix: payload.prix, description: payload.description ?? '', disponible: payload.disponible === undefined ? 1 : Number(payload.disponible), image: payload.image ?? null }),
      })
      return toItem(result)
    },
    update: async (id: number, payload: { nom?: string; categorie_id?: number; prix?: number; description?: string; disponible?: boolean | number }) => {
      const result = await request<any>(`/menu/items/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          nom: payload.nom,
          categorie_id: payload.categorie_id,
          prix: payload.prix,
          description: payload.description,
          disponible: payload.disponible !== undefined ? Number(payload.disponible) : undefined,
        }),
      })
      return toItem(result)
    },
    delete: async (id: number) => {
      await request(`/menu/items/${id}`, { method: 'DELETE' })
      return true
    },
    updateAvailability: async (id: number, available: boolean | number) => {
      const result = await request<any>(`/menu/items/${id}/availability`, {
        method: 'PATCH',
        body: JSON.stringify({ disponible: Number(available) }),
      })
      return toItem(result)
    },
    uploadImage: async (id: number, file: File) => {
      const formData = new FormData();
      formData.append('image', file)
      const result = await request<{ image: string }>(`/menu/items/${id}/image`, {
        method: 'POST',
        body: formData,
      })
      return imageUrl(result.image)
    },
    deleteImage: async (id: number) => {
      await request(`/menu/items/${id}/image`, { method: 'DELETE' })
      return true
    },
  },

  specials: {
    list: async (date?: string) => {
      const rows = await request<any[]>(`/specials${date ? buildQuery({ date }) : ''}`)
      return rows.map(toItem)
    },
    // Le backend remplace la liste du jour (PUT /specials). On calcule la nouvelle liste ici.
    toggle: async (id: number, date?: string) => {
      const target = date || new Date().toISOString().slice(0, 10)
      const current = await request<any[]>(`/specials${buildQuery({ date: target })}`)
      const ids = current.map((row) => Number(row.article_id ?? row.id ?? row.articleId))
      const nextIds = ids.includes(id) ? ids.filter((value) => value !== id) : [...ids, id]
      await request<any[]>('/specials', {
        method: 'PUT',
        body: JSON.stringify({ date: target, items: nextIds.map((articleId) => ({ article_id: articleId })) }),
      })
      const refreshed = await request<any[]>(`/specials${buildQuery({ date: target })}`)
      return refreshed.map(toItem)
    },
  },

  orders: {
    list: async () => {
      const rows = await request<any[]>('/orders')
      return rows.map(toOrder)
    },
    create: async (payload: { tableId: number; waiterId: number; status: OrderStatus; lines: Array<{ itemId: number; quantity: number; note?: string; unitPrice: number }> }) => {
      const result = await request<any>('/orders', {
        method: 'POST',
        body: JSON.stringify({
          table_id: payload.tableId,
          serveur_id: payload.waiterId,
          statut: payload.status,
          items: payload.lines.map((line) => ({
            item_id: line.itemId,
            quantite: line.quantity,
            remarque: line.note ?? "",
            prix_unitaire: line.unitPrice,
          })),
        }),
      })
      return toOrder(result)
    },
    update: async (id: number, status: OrderStatus) => {
      const result = await request<any>(`/orders/${id}/status`, {
        method: 'PATCH',
        body: JSON.stringify({ status, statut: status }),
      })
      return toOrder(result)
    },
    cancel: async (id: number, reason: string) => {
      const result = await request<any>(`/orders/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ motif: reason }),
      })
      return toOrder(result)
    },
  },

  bills: {
    create: async (payload: { tableId: number; mode: string; remise: number; taxe: number }) => {
      const result = await request<any>('/bills/payments', {
        method: 'POST',
        body: JSON.stringify({ table_id: payload.tableId, mode: payload.mode, remise: payload.remise, taxe: payload.taxe }),
      })
      return toPayment(result)
    },
    cancel: async (id: number, reason: string) => {
      const result = await request<any>(`/bills/payments/${id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ motif: reason }),
      })
      return toPayment(result)
    },
    forTable: async (tableId: number) => {
      const bill = await request<any>(`/bills/table/${tableId}`)
      return {
        tableId: Number(bill?.table_id ?? tableId),
        tableNumber: Number(bill?.numero_table ?? bill?.table_number ?? bill?.numero ?? tableId),
        items: Array.isArray(bill?.items)
          ? bill.items.map((line: any) => ({
              id: Number(line?.id ?? 0),
              itemId: Number(line?.item_id ?? line?.itemId ?? 0),
              quantity: Number(line?.quantite ?? line?.quantity ?? 1),
              unitPrice: Number(line?.prix_unitaire ?? line?.unitPrice ?? 0),
              note: safeString(line?.remarque ?? line?.note ?? ""),
              name: safeString(line?.nom ?? line?.name ?? ""),
              total: Number(line?.total ?? 0),
            }))
          : [],
        total: Number(bill?.total ?? 0),
      }
    },
  },

  history: {
    orders: async (params: Record<string, string | number | undefined> = {}) => {
      const result = await request<any[]>(`/history/orders${buildQuery(params)}`)
      return result.map(toOrder)
    },
    payments: async (params: Record<string, string | number | undefined> = {}) => {
      const result = await request<any[]>(`/history/payments${buildQuery(params)}`)
      return result.map(toPayment)
    },
  },

  revenue: {
    today: async () => {
      // Le backend renvoie une ligne par mode de paiement ([] si aucun paiement).
      const rows = await request<any[]>('/revenue/today')
      return (Array.isArray(rows) ? rows : []).reduce((sum, row) => sum + Number(row?.total ?? 0), 0)
    },
    list: async (params: { from: string; to: string }) => await request<any[]>(`/revenue/daily?from=${encodeURIComponent(params.from)}&to=${encodeURIComponent(params.to)}`),
    monthly: async (year: number) => await request<any[]>(`/revenue/monthly?year=${year}`),
  },

  users: {
    list: async () => {
      const rows = await request<any[]>('/users')
      return rows.map(toUser)
    },
    validate: async (id: number, role: Role) => {
      const result = await request<any>(`/users/${id}/validate`, {
        method: 'PATCH',
        body: JSON.stringify({ role }),
      })
      return toUser(result)
    },
    update: async (id: number, payload: Partial<User> & { status?: AccountStatus }) => {
      // Le backend attend les colonnes SQL (nom, statut_compte, ...).
      const body: Record<string, unknown> = {}
      if (payload.status !== undefined) body.statut_compte = payload.status
      if (payload.name !== undefined) body.nom = payload.name
      if (payload.login !== undefined) body.login = payload.login
      if (payload.role !== undefined) body.role = payload.role
      const result = await request<any>(`/users/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(body),
      })
      return toUser(result)
    },
    remove: async (id: number) => {
      await request(`/users/${id}`, { method: 'DELETE' })
      return true
    },
    resetPassword: async (id: number, password: string) => {
      const result = await request<{ message: string }>(`/users/${id}/password`, {
        method: 'PATCH',
        body: JSON.stringify({ nouveau_mot_de_passe: password }),
      })
      return result
    },
  },

  audit: {
    list: async () => {
      const rows = await request<any[]>('/audit')
      return rows.map(toAuditEntry)
    },
  },
}

export { toCategory, toItem, toOrder, toPayment, toTable, toUser, toAuditEntry }
