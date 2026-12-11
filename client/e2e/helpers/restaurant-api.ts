import { request as playwrightRequest, type APIRequestContext } from "@playwright/test"

export const API_URL = (process.env.E2E_API_URL ?? "http://localhost:5000/api").replace(/\/$/, "")
export const API_ORIGIN = API_URL.replace(/\/api$/, "")
export const ADMIN_EMAIL = process.env.E2E_ADMIN_EMAIL ?? "admin@varyco.mg"
export const ADMIN_PASSWORD = process.env.E2E_ADMIN_PASSWORD ?? "admin1234"
export const TEST_PASSWORD = "E2eTest1234!"

export type Role = "admin" | "serveur" | "cuisinier" | "caissier"

export type CreatedUser = {
  id: number
  name: string
  email: string
  password: string
  role: Role
}

export type RawTable = { id: number; numero: number; capacite: number; etat?: string }
export type RawOrder = {
  id: number
  table_id: number
  serveur_id: number | null
  statut: string
  cree_le?: string
}
export type RawItem = {
  id: number
  nom: string
  prix: number
  categorie_id: number
  disponible: number | boolean
}
export type RawPayment = {
  id: number
  table_id: number
  montant_sous_total: number
  remise: number
  taxe: number
  montant_total: number
  mode: string
  statut: string
  numero_recu: string
  paye_le?: string
}

export const E2E_TABLE_NUMBER = 900

export function uniqueEmail(prefix: string) {
  const nonce = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  return `e2e-${prefix}-${nonce}@varyco.test`
}

export function uniqueName(prefix: string) {
  return `${prefix} ${Math.random().toString(36).slice(2, 6).toUpperCase()}`
}

/**
 * Petit client HTTP de l'API réelle, utilisé pour préparer / nettoyer les
 * données des tests E2E (comptes, tables, commandes).
 */
export class RestaurantApi {
  private constructor(private readonly ctx: APIRequestContext) {}

  static async create() {
    const ctx = await playwrightRequest.newContext({
      baseURL: API_ORIGIN,
      extraHTTPHeaders: { Accept: "application/json" },
    })
    return new RestaurantApi(ctx)
  }

  async dispose() {
    await this.ctx.dispose()
  }

  private async req<T>(method: string, path: string, body?: unknown, token?: string): Promise<T> {
    const response = await this.ctx.fetch(`/api${path}`, {
      method,
      data: body as Record<string, unknown> | undefined,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    const text = await response.text()
    let payload: unknown = undefined
    if (text) {
      try {
        payload = JSON.parse(text)
      } catch {
        payload = text
      }
    }
    if (!response.ok()) {
      throw new Error(`[E2E API] ${method} ${path} -> ${response.status()} ${text}`)
    }
    return payload as T
  }

  async login(email: string, password: string) {
    return this.req<{ token: string; user: Record<string, unknown> }>("POST", "/auth/login", {
      email,
      mot_de_passe: password,
    })
  }

  async adminLogin() {
    return this.login(ADMIN_EMAIL, ADMIN_PASSWORD)
  }

  async adminToken() {
    return (await this.adminLogin()).token
  }

  async register(input: { name: string; email: string; password: string; role: Role }) {
    const result = await this.req<{ user: { id: number; nom: string; email: string; role: string } }>(
      "POST",
      "/auth/register",
      {
        nom: input.name,
        email: input.email,
        mot_de_passe: input.password,
        role_demande: input.role,
      },
    )
    return result.user
  }

  /** Crée un compte déjà actif (inscription + validation admin). */
  async createActivatedUser(role: Role, namePrefix = "E2E"): Promise<CreatedUser> {
    const email = uniqueEmail(role)
    const name = uniqueName(namePrefix)
    const user = await this.register({ name, email, password: TEST_PASSWORD, role })
    const token = await this.adminToken()
    await this.req("PATCH", `/users/${user.id}/validate`, { role }, token)
    return { id: Number(user.id), name, email, password: TEST_PASSWORD, role }
  }

  async listUsers() {
    const token = await this.adminToken()
    return this.req<Array<Record<string, unknown>>>("GET", "/users", undefined, token)
  }

  async findUserByEmail(email: string) {
    return (await this.listUsers()).find((user) => String(user.email ?? "").toLowerCase() === email.toLowerCase())
  }

  async deleteUser(id: number) {
    const token = await this.adminToken()
    await this.req("DELETE", `/users/${id}`, undefined, token)
  }

  async resetUserPassword(id: number, password: string) {
    const token = await this.adminToken()
    await this.req("PATCH", `/users/${id}/password`, { nouveau_mot_de_passe: password }, token)
  }

  async listTables() {
    return this.req<RawTable[]>("GET", "/tables")
  }

  async createTable(payload: { numero: number; capacite?: number }) {
    const token = await this.adminToken()
    return this.req<RawTable>("POST", "/tables", {
      numero: payload.numero,
      capacite: payload.capacite ?? 4,
      etat: "libre",
    }, token)
  }

  async deleteTable(id: number) {
    const token = await this.adminToken()
    await this.req("DELETE", `/tables/${id}`, undefined, token)
  }

  async ensureE2ETable() {
    const tables = await this.listTables()
    const existing = tables.find((table) => Number(table.numero) === E2E_TABLE_NUMBER)
    if (existing) return { id: Number(existing.id), number: E2E_TABLE_NUMBER }
    const created = await this.createTable({ numero: E2E_TABLE_NUMBER, capacite: 4 })
    return { id: Number(created.id), number: E2E_TABLE_NUMBER }
  }

  async listOrders(token?: string) {
    const effectiveToken = token ?? (await this.adminToken())
    return this.req<RawOrder[]>("GET", "/orders", undefined, effectiveToken)
  }

  async createOrder(
    token: string,
    payload: { tableId: number; serveurId: number; itemId: number; quantity?: number; note?: string },
  ) {
    return this.req<{ id: number }>(
      "POST",
      "/orders",
      {
        table_id: payload.tableId,
        serveur_id: payload.serveurId,
        statut: "envoyee",
        items: [
          {
            item_id: payload.itemId,
            quantite: payload.quantity ?? 1,
            remarque: payload.note ?? "",
          },
        ],
      },
      token,
    )
  }

  async updateOrderStatus(token: string, id: number, status: string) {
    await this.req("PATCH", `/orders/${id}/status`, { status, statut: status }, token)
  }

  async cancelOrder(token: string, id: number, motif = "Nettoyage E2E") {
    await this.req("PATCH", `/orders/${id}/cancel`, { motif }, token)
  }

  /** Annule les commandes encore actives de la table E2E pour isoler chaque run. */
  async cleanupActiveOrdersOnTable(tableId: number) {
    const token = await this.adminToken()
    const orders = await this.listOrders(token)
    const active = orders.filter(
      (order) =>
        Number(order.table_id) === Number(tableId) &&
        !["payee", "annulee"].includes(String(order.statut)),
    )
    for (const order of active) {
      await this.cancelOrder(token, Number(order.id)).catch(() => undefined)
    }
  }

  async listMenu() {
    return this.req<RawItem[]>("GET", "/menu/items")
  }

  async setItemAvailability(id: number, available: boolean) {
    const token = await this.adminToken()
    await this.req("PATCH", `/menu/items/${id}/availability`, { disponible: available ? 1 : 0 }, token)
  }

  async listHistoryPayments(token?: string) {
    const effectiveToken = token ?? (await this.adminToken())
    return this.req<RawPayment[]>("GET", "/history/payments", undefined, effectiveToken)
  }

  /** Encaisse directement via l'API (préparation de scénarios de reçu). */
  async createPayment(payload: { tableId: number; mode?: string; remise?: number; taxe?: number }) {
    const token = await this.adminToken()
    return this.req<RawPayment>(
      "POST",
      "/bills/payments",
      {
        table_id: payload.tableId,
        mode: payload.mode ?? "especes",
        remise: payload.remise ?? 0,
        taxe: payload.taxe ?? 0,
      },
      token,
    )
  }

  async cancelPayment(id: number, motif = "Nettoyage E2E") {
    const token = await this.adminToken()
    await this.req("PATCH", `/bills/payments/${id}/cancel`, { motif }, token)
  }
}
