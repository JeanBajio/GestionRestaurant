import { useState } from "react"
import { createColumnHelper } from "@tanstack/react-table"
import { DataTable, dataTableFeatures, type DataTableColumn, type DataTableFilterDef } from "@/components/data-table"
import { Select } from "@/components/ui/select"
import { formatAr, roles, statusInfo, type AuditEntry, type Order, type OrderStatus, type Payment, type Role, type Table as RestaurantTable, type User } from "@/lib/api"

const orderHelper = createColumnHelper<typeof dataTableFeatures, Order>()
const paymentHelper = createColumnHelper<typeof dataTableFeatures, Payment>()
const tableHelper = createColumnHelper<typeof dataTableFeatures, RestaurantTable>()
const userHelper = createColumnHelper<typeof dataTableFeatures, User>()
const auditHelper = createColumnHelper<typeof dataTableFeatures, AuditEntry>()

function waiterFilter(orders: Order[], users: User[]): DataTableFilterDef {
  const names = Array.from(
    new Set(orders.map((order) => users.find((user) => user.id === order.waiterId)?.name || "Serveur")),
  ).sort((a, b) => a.localeCompare(b, "fr"))
  return {
    id: "waiter",
    label: "Serveur",
    type: "select",
    options: names.map((name) => ({ value: name, label: name })),
  }
}

function OrderBadge({ status }: { status: OrderStatus }) {
  const info = statusInfo[status]
  return <span className={`status status-${info.color}`}><i />{info.label}</span>
}

function PaymentBadge({ status }: { status: Payment["status"] }) {
  return <span className={`status ${status === "valide" ? "status-green" : "status-red"}`}><i />{status === "valide" ? "Validé" : "Annulé"}</span>
}

function AccountBadge({ status }: { status: User["status"] }) {
  const label = status === "actif" ? "Actif" : status === "en_attente" ? "En attente" : "Inactif"
  const color = status === "actif" ? "green" : status === "en_attente" ? "amber" : "slate"
  return <span className={`status status-${color}`}><i />{label}</span>
}

function orderTotal(order: Order) {
  return order.lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0)
}

function formatTime(timestamp: number) {
  return new Date(timestamp).toLocaleTimeString("fr-FR", { hour: "2-digit", minute: "2-digit" })
}

function formatDate(timestamp: string | number) {
  return new Date(timestamp).toLocaleString("fr-FR")
}

/** Date et heure : l'historique couvre plusieurs jours, l'heure seule est ambiguë. */
function formatDateTime(timestamp: string | number) {
  return new Date(timestamp).toLocaleString("fr-FR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })
}

function methodFilters(payments: Payment[]): DataTableFilterDef {
  const methods = Array.from(new Set(payments.map((payment) => payment.method))).sort((a, b) => a.localeCompare(b))
  return {
    id: "method",
    label: "Mode de paiement",
    type: "select",
    options: methods.map((method) => ({ value: method, label: method })),
  }
}

export function RecentOrdersTable({
  orders,
  users,
  tables = [],
  loading = false,
}: {
  orders: Order[]
  users: User[]
  tables?: RestaurantTable[]
  loading?: boolean
}) {
  const columns = [
    orderHelper.accessor("id", {
      header: "Commande",
      cell: (info) => <span className="bold">#{info.getValue()}</span>,
    }),
    orderHelper.accessor("tableId", {
      header: "Table",
      filterFn: "equalsString",
      cell: (info) => `Table ${tables.find((entry) => entry.id === info.getValue())?.number ?? info.getValue()}`,
    }),
    orderHelper.accessor((row) => users.find((user) => user.id === row.waiterId)?.name || "Serveur", {
      id: "waiter",
      header: "Serveur",
      filterFn: "equalsString",
    }),
    orderHelper.accessor((row) => row.createdAt, {
      id: "time",
      header: "Heure",
      filterFn: "dateIs",
      cell: (info) => formatTime(info.getValue()),
    }),
    orderHelper.accessor("status", {
      header: "Statut",
      filterFn: "equalsString",
      cell: (info) => <OrderBadge status={info.getValue()} />,
    }),
  ] as DataTableColumn<Order>[]

  return (
    <DataTable
      tableId="dashboard-orders"
      data={orders}
      columns={columns}
      searchPlaceholder="Rechercher une commande, une table, un serveur…"
      emptyMessage="Aucune commande pour le moment."
      initialPageSize={5}
      enableGlobalFilter={false}
      loading={loading}
    />
  )
}

export function HistoryOrdersTable({
  orders,
  users,
  canCancel,
  onCancel,
  loading = false,
}: {
  orders: Order[]
  users: User[]
  canCancel: boolean
  onCancel: (order: Order) => void
  loading?: boolean
}) {
  const columns = [
    orderHelper.accessor("id", {
      header: "Commande",
      cell: (info) => <span className="bold">#{info.getValue()}</span>,
    }),
    orderHelper.accessor("tableId", {
      header: "Table",
      cell: (info) => `Table ${info.getValue()}`,
    }),
    orderHelper.accessor((row) => users.find((user) => user.id === row.waiterId)?.name || "Serveur", {
      id: "waiter",
      header: "Serveur",
      filterFn: "equalsString",
    }),
    orderHelper.accessor((row) => row.createdAt, {
      id: "time",
      header: "Date & heure",
      filterFn: "dateIs",
      cell: (info) => formatDateTime(info.getValue()),
    }),
    orderHelper.accessor("status", {
      header: "Statut",
      filterFn: "equalsString",
      cell: (info) => <OrderBadge status={info.getValue()} />,
    }),
    orderHelper.accessor((row) => orderTotal(row), {
      id: "total",
      header: "Total",
      cell: (info) => formatAr(info.getValue()),
    }),
    orderHelper.display({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => {
        const order = info.row.original
        if (!canCancel) return <span className="muted">—</span>
        if (order.status === "annulee" || order.status === "payee") return <span className="muted">—</span>
        return <button type="button" className="text-action" onClick={() => onCancel(order)}>Annuler</button>
      },
    }),
  ] as DataTableColumn<Order>[]

  return (
    <DataTable
      tableId="history-orders"
      data={orders}
      columns={columns}
      searchPlaceholder="Rechercher une commande, une table, un serveur, un statut…"
      emptyMessage="Aucune commande trouvée avec ces filtres."
      initialPageSize={10}
      initialSorting={[{ id: "time", desc: true }]}
      filters={[waiterFilter(orders, users), { id: "time", label: "Date de commande", type: "date" }]}
      loading={loading}
    />
  )
}

export function HistoryPaymentsTable({
  payments,
  canCancel,
  onCancel,
  loading = false,
}: {
  payments: Payment[]
  canCancel: boolean
  onCancel: (payment: Payment) => void
  loading?: boolean
}) {
  const columns = [
    paymentHelper.accessor("receipt", {
      header: "Reçu",
      cell: (info) => <span className="bold">{info.getValue()}</span>,
    }),
    paymentHelper.accessor("orderId", {
      header: "Commande",
      cell: (info) => `#${info.getValue()}`,
    }),
    paymentHelper.accessor("date", {
      header: "Date",
      filterFn: "dateIs",
      cell: (info) => formatDate(info.getValue()),
    }),
    paymentHelper.accessor("method", { header: "Mode", filterFn: "equalsString" }),
    paymentHelper.accessor("amount", {
      header: "Montant",
      cell: (info) => formatAr(info.getValue()),
    }),
    paymentHelper.accessor("status", {
      header: "Statut",
      filterFn: "equalsString",
      cell: (info) => <PaymentBadge status={info.getValue()} />,
    }),
    paymentHelper.display({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => {
        const payment = info.row.original
        if (!canCancel || payment.status !== "valide") return <span className="muted">—</span>
        return <button type="button" className="text-action" onClick={() => onCancel(payment)}>Annuler</button>
      },
    }),
  ] as DataTableColumn<Payment>[]

  return (
    <DataTable
      tableId="history-payments"
      data={payments}
      columns={columns}
      searchPlaceholder="Rechercher un reçu, une commande, un mode de paiement…"
      emptyMessage="Aucun paiement trouvé avec ces filtres."
      initialPageSize={10}
      initialSorting={[{ id: "date", desc: true }]}
      filters={[methodFilters(payments), { id: "date", label: "Date de paiement", type: "date" }]}
      loading={loading}
    />
  )
}

export function RevenuePaymentsTable({ payments, loading = false }: { payments: Payment[]; loading?: boolean }) {
  const columns = [
    paymentHelper.accessor("receipt", {
      header: "Reçu",
      cell: (info) => <span className="bold">{info.getValue()}</span>,
    }),
    paymentHelper.accessor("date", {
      header: "Date",
      filterFn: "dateIs",
      cell: (info) => formatDate(info.getValue()),
    }),
    paymentHelper.accessor("method", { header: "Mode", filterFn: "equalsString" }),
    paymentHelper.accessor("amount", {
      header: "Montant",
      cell: (info) => formatAr(info.getValue()),
    }),
  ] as DataTableColumn<Payment>[]

  return (
    <DataTable
      tableId="revenue-payments"
      data={payments}
      columns={columns}
      searchPlaceholder="Rechercher un reçu, un mode de paiement…"
      emptyMessage="Aucun paiement validé sur la période."
      initialPageSize={10}
      initialSorting={[{ id: "date", desc: true }]}
      filters={[
        methodFilters(payments),
        { id: "date", label: "Date de paiement", type: "date" },
      ]}
      loading={loading}
    />
  )
}

export function AdminTablesTable({
  tables,
  orders,
  onEdit,
  onRemove,
  loading = false,
}: {
  tables: RestaurantTable[]
  orders: Order[]
  onEdit: (table: RestaurantTable) => void
  onRemove: (table: RestaurantTable) => void
  loading?: boolean
}) {
  const columns = [
    tableHelper.accessor("number", {
      header: "Table",
      cell: (info) => <span className="bold">Table {info.getValue()}</span>,
    }),
    tableHelper.accessor("seats", {
      header: "Capacité",
      filterFn: "equalsString",
      cell: (info) => `${info.getValue()} couverts`,
    }),
    tableHelper.accessor((row) => orders.some((order) => order.tableId === row.id && !["payee", "annulee"].includes(order.status)) ? "occupee" : "libre", {
      id: "status",
      header: "État",
      filterFn: "equalsString",
      cell: (info) => {
        const occupied = info.getValue() === "occupee"
        return <span className={`status ${occupied ? "status-amber" : "status-green"}`}><i />{occupied ? "Occupée" : "Libre"}</span>
      },
    }),
    tableHelper.display({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => (
        <div className="data-table-actions">
          <button type="button" className="text-action" onClick={() => onEdit(info.row.original)}>Modifier</button>
          <button type="button" className="text-action danger" onClick={() => onRemove(info.row.original)}>Supprimer</button>
        </div>
      ),
    }),
  ] as DataTableColumn<RestaurantTable>[]

  const capacities = Array.from(new Set(tables.map((entry) => entry.seats))).sort((a, b) => a - b)

  return (
    <DataTable
      tableId="admin-tables"
      data={tables}
      columns={columns}
      searchPlaceholder="Rechercher une table par numéro ou capacité…"
      emptyMessage="Aucune table configurée."
      initialPageSize={10}
      filters={[
        {
          id: "status",
          label: "État",
          type: "select",
          options: [
            { value: "libre", label: "Libre" },
            { value: "occupee", label: "Occupée" },
          ],
        },
        {
          id: "seats",
          label: "Capacité",
          type: "select",
          options: capacities.map((seats) => ({ value: String(seats), label: `${seats} couverts` })),
        },
      ]}
      loading={loading}
    />
  )
}

function PendingRoleAction({ user, onValidate }: { user: User; onValidate: (user: User, role: Role) => void }) {
  const [role, setRole] = useState<Role>(user.roleDemande ?? "serveur")
  return (
    <div className="data-table-actions">
      <Select className="w-auto" value={role} onChange={(event) => setRole(event.target.value as Role)} aria-label={`Rôle de ${user.name}`}>
        {roles.filter((entry) => entry.id !== "admin").map((entry) => (
          <option key={entry.id} value={entry.id}>{entry.label}</option>
        ))}
      </Select>
      <button type="button" className="text-action" onClick={() => onValidate(user, role)}>Valider</button>
    </div>
  )
}

export function StaffTable({
  users,
  canManage,
  onValidate,
  onToggleStatus,
  onResetPassword,
  onRemove,
  loading = false,
}: {
  users: User[]
  canManage: boolean
  onValidate: (user: User, role: Role) => void
  onToggleStatus: (user: User) => void
  onResetPassword: (user: User) => void
  onRemove: (user: User) => void
  loading?: boolean
}) {
  const columns = [
    userHelper.accessor("name", {
      header: "Membre",
      cell: (info) => {
        const user = info.row.original
        return (
          <div className="member-cell">
            <span className="avatar">{user.name.slice(0, 1)}</span>
            <span className="member-info">
              <b>{user.name}</b>
            </span>
          </div>
        )
      },
    }),
    userHelper.accessor((row) => row.email || row.login, {
      id: "email",
      header: "E-mail / Identifiant",
      cell: (info) => {
        const user = info.row.original
        return (
          <>
            {info.getValue()}
            {user.email && <small className="member-email">identifiant : {user.login}</small>}
          </>
        )
      },
    }),
    userHelper.accessor((row) => row.role || row.roleDemande || "", {
      id: "role",
      header: "Rôle",
      filterFn: "equalsString",
      cell: (info) => {
        const user = info.row.original
        if (user.role) return roles.find((entry) => entry.id === user.role)?.label ?? user.role
        if (user.roleDemande) return `${roles.find((entry) => entry.id === user.roleDemande)?.label ?? user.roleDemande} (demandé)`
        return "À attribuer"
      },
    }),
    userHelper.accessor("status", {
      header: "Statut",
      filterFn: "equalsString",
      cell: (info) => <AccountBadge status={info.getValue()} />,
    }),
    userHelper.accessor((row) => (row.online ? "online" : "offline"), {
      id: "presence",
      header: "Présence",
      filterFn: "equalsString",
      cell: (info) => {
        const online = info.getValue() === "online"
        return <span className={`status ${online ? "status-green" : "status-slate"}`}><i />{online ? "En ligne" : "Hors ligne"}</span>
      },
    }),
    userHelper.display({
      id: "actions",
      header: "Actions",
      enableSorting: false,
      cell: (info) => {
        const user = info.row.original
        if (!canManage) return <span className="muted">—</span>
        if (user.status === "en_attente") {
          return <PendingRoleAction user={user} onValidate={onValidate} />
        }
        return (
          <div className="data-table-actions">
            <button type="button" className="text-action" onClick={() => onToggleStatus(user)}>
              {user.status === "actif" ? "Désactiver" : "Activer"}
            </button>
            <button type="button" className="text-action" onClick={() => onResetPassword(user)}>Réinit. mot de passe</button>
            <button type="button" className="text-action danger" onClick={() => onRemove(user)}>Supprimer</button>
          </div>
        )
      },
    }),
  ] as DataTableColumn<User>[]

  return (
    <DataTable
      tableId="staff"
      data={users}
      columns={columns}
      searchPlaceholder="Rechercher un membre par nom, e-mail ou identifiant…"
      emptyMessage="Aucun membre dans l’équipe."
      initialPageSize={10}
      filters={[
        {
          id: "role",
          label: "Rôle",
          type: "select",
          options: roles.map((entry) => ({ value: entry.id, label: entry.label })),
        },
        {
          id: "status",
          label: "Statut",
          type: "select",
          options: [
            { value: "actif", label: "Actif" },
            { value: "en_attente", label: "En attente" },
            { value: "inactif", label: "Inactif" },
          ],
        },
        {
          id: "presence",
          label: "Présence",
          type: "select",
          options: [
            { value: "online", label: "En ligne" },
            { value: "offline", label: "Hors ligne" },
          ],
        },
      ]}
      loading={loading}
    />
  )
}

const AUDIT_ACTION_COLORS: Record<string, string> = {
  "Inscription": "teal",
  "Connexion": "green",
  "Échec de connexion": "amber",
  "Compte bloqué": "red",
  "Mot de passe modifié": "amber",
  "Compte validé": "green",
  "Compte modifié": "blue",
  "Compte désactivé": "slate",
  "Compte supprimé": "red",
  "Commande créée": "blue",
  "Statut commande": "violet",
  "Commande annulée": "red",
  "Article ajouté": "teal",
  "Paiement encaissé": "green",
  "Paiement annulé": "red",
  "Table créée": "green",
  "Table modifiée": "blue",
  "Table supprimée": "red",
  "Article créé": "green",
  "Article modifié": "blue",
  "Article supprimé": "red",
}

function AuditActionBadge({ action }: { action: string }) {
  const color = AUDIT_ACTION_COLORS[action] ?? "slate"
  return <span className={`status status-${color} audit-action-badge`}><i />{action}</span>
}

export function AuditTable({ entries, loading = false }: { entries: AuditEntry[]; loading?: boolean }) {
  const columns = [
    auditHelper.accessor("date", {
      header: "Date & heure",
      filterFn: "dateIs",
      cell: (info) => <span className="audit-date-cell">{formatDate(info.getValue())}</span>,
    }),
    auditHelper.accessor("user", {
      header: "Utilisateur",
      filterFn: "equalsString",
      cell: (info) => <span className="bold">{info.getValue()}</span>,
    }),
    auditHelper.accessor("action", {
      header: "Action",
      filterFn: "equalsString",
      cell: (info) => <AuditActionBadge action={info.getValue()} />,
    }),
    auditHelper.accessor("detail", {
      header: "Détail",
      enableSorting: false,
      cell: (info) => <span className="audit-detail-cell">{info.getValue()}</span>,
    }),
  ] as DataTableColumn<AuditEntry>[]

  const actions = Array.from(new Set(entries.map((entry) => entry.action))).sort((a, b) => a.localeCompare(b))
  const actors = Array.from(new Set(entries.map((entry) => entry.user))).sort((a, b) => a.localeCompare(b, "fr"))

  return (
    <DataTable
      tableId="audit"
      data={entries}
      columns={columns}
      searchPlaceholder="Rechercher une action, un utilisateur ou un détail…"
      emptyMessage="Aucune entrée dans le journal."
      initialPageSize={10}
      initialSorting={[{ id: "date", desc: true }]}
      filters={[
        {
          id: "action",
          label: "Type d’action",
          type: "select",
          options: actions.map((action) => ({ value: action, label: action })),
        },
        {
          id: "user",
          label: "Utilisateur",
          type: "select",
          options: actors.map((actor) => ({ value: actor, label: actor })),
        },
        { id: "date", label: "Date de l’action", type: "date" },
      ]}
      loading={loading}
    />
  )
}
