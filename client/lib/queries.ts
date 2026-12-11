import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { api, type AccountStatus, type OrderStatus, type Role } from "@/lib/api"

/**
 * Clés de cache centralisées. Elles permettent d'invalider précisément une
 * ressource après une mutation sans jeter tout le cache de l'application.
 */
export const queryKeys = {
  session: (token: string | null) => ["session", token] as const,
  menu: ["menu"] as const,
  categories: ["categories"] as const,
  tables: ["tables"] as const,
  orders: ["orders"] as const,
  users: ["users"] as const,
  payments: ["payments"] as const,
  audit: ["audit"] as const,
  history: {
    all: ["history"] as const,
    orders: (params: Record<string, unknown>) => ["history", "orders", params] as const,
    payments: (params: Record<string, unknown>) => ["history", "payments", params] as const,
  },
  revenue: {
    all: ["revenue"] as const,
    today: ["revenue", "today"] as const,
    daily: (from: string, to: string) => ["revenue", "daily", from, to] as const,
    monthly: (year: number) => ["revenue", "monthly", year] as const,
  },
  bill: (tableId: number) => ["bill", tableId] as const,
  bills: ["bill"] as const,
}

export function useSessionQuery(token: string | null) {
  return useQuery({
    queryKey: queryKeys.session(token),
    queryFn: () => api.auth.me(),
    enabled: Boolean(token),
    staleTime: 60_000,
    retry: false,
  })
}

export function useMenuQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.menu,
    queryFn: () => api.menu.list(),
    enabled,
    staleTime: 60_000,
  })
}

export function useCategoriesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.categories,
    queryFn: () => api.categories.list(),
    enabled,
    staleTime: 5 * 60_000,
  })
}

export function useTablesQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.tables,
    queryFn: () => api.tables.list(),
    enabled,
    staleTime: 60_000,
  })
}

export function useOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.orders,
    queryFn: () => api.orders.list(),
    enabled,
    // Les commandes sont rafraîchies par les événements Socket.IO,
    // le cache local évite les appels redondants entre deux événements.
    staleTime: 15_000,
  })
}

export function useUsersQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.users,
    queryFn: () => api.users.list(),
    enabled,
    staleTime: 30_000,
  })
}

export function usePaymentsQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.payments,
    queryFn: () => api.history.payments(),
    enabled,
    staleTime: 30_000,
  })
}

export function useAuditQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.audit,
    queryFn: () => api.audit.list(),
    enabled,
    staleTime: 30_000,
  })
}

export function useHistoryOrdersQuery(params: Record<string, string | number | undefined>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.history.orders(params),
    queryFn: () => api.history.orders(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useHistoryPaymentsQuery(params: Record<string, string | number | undefined>, enabled = true) {
  return useQuery({
    queryKey: queryKeys.history.payments(params),
    queryFn: () => api.history.payments(params),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  })
}

export function useTodayRevenueQuery(enabled = true) {
  return useQuery({
    queryKey: queryKeys.revenue.today,
    queryFn: () => api.revenue.today(),
    enabled,
    staleTime: 30_000,
  })
}

export function useDailyRevenueQuery(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: queryKeys.revenue.daily(from, to),
    queryFn: () => api.revenue.list({ from, to }),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 60_000,
  })
}

export function useMonthlyRevenueQuery(year: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.revenue.monthly(year),
    queryFn: () => api.revenue.monthly(year),
    enabled,
    staleTime: 5 * 60_000,
  })
}

export function useBillQuery(tableId: number, enabled = true) {
  return useQuery({
    queryKey: queryKeys.bill(tableId),
    queryFn: () => api.bills.forTable(tableId),
    enabled,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  })
}

/** Invalide toutes les données métier (utilisé après les actions du personnel). */
export function useInvalidateRestaurantData() {
  const client = useQueryClient()
  return () => client.invalidateQueries()
}

type MutationOptions = {
  invalidate?: ReadonlyArray<readonly unknown[]>
}

function useRestaurantMutation<TData, TVariables>(
  mutationFn: (variables: TVariables) => Promise<TData>,
  options: MutationOptions = {},
) {
  const client = useQueryClient()
  return useMutation({
    mutationFn,
    onSuccess: async () => {
      if (options.invalidate?.length) {
        await Promise.all(
          options.invalidate.map((queryKey) => client.invalidateQueries({ queryKey })),
        )
      } else {
        await client.invalidateQueries()
      }
    },
  })
}

export function useUpdateOrderStatusMutation() {
  return useRestaurantMutation(
    ({ id, status }: { id: number; status: OrderStatus }) => api.orders.update(id, status),
    { invalidate: [queryKeys.orders, queryKeys.history.all, queryKeys.bills] },
  )
}

export function useCancelOrderMutation() {
  return useRestaurantMutation(
    ({ id, reason }: { id: number; reason: string }) => api.orders.cancel(id, reason),
    { invalidate: [queryKeys.orders, queryKeys.history.all] },
  )
}

export function useCreateOrderMutation() {
  return useRestaurantMutation(
    (payload: Parameters<typeof api.orders.create>[0]) => api.orders.create(payload),
    { invalidate: [queryKeys.orders, queryKeys.history.all] },
  )
}

export function useCreatePaymentMutation() {
  return useRestaurantMutation(
    (payload: Parameters<typeof api.bills.create>[0]) => api.bills.create(payload),
    { invalidate: [queryKeys.payments, queryKeys.orders, queryKeys.history.all, queryKeys.revenue.all, queryKeys.bills] },
  )
}

export function useCancelPaymentMutation() {
  return useRestaurantMutation(
    ({ id, reason }: { id: number; reason: string }) => api.bills.cancel(id, reason),
    { invalidate: [queryKeys.payments, queryKeys.history.all, queryKeys.revenue.all] },
  )
}

export function useUpdateAvailabilityMutation() {
  return useRestaurantMutation(
    ({ id, available }: { id: number; available: boolean | number }) =>
      api.menu.updateAvailability(id, available),
    { invalidate: [queryKeys.menu, queryKeys.orders] },
  )
}

export function useUpdateMenuItemMutation() {
  return useRestaurantMutation(
    ({ id, payload }: { id: number; payload: Parameters<typeof api.menu.update>[1] }) =>
      api.menu.update(id, payload),
    { invalidate: [queryKeys.menu] },
  )
}

export function useCreateMenuItemMutation() {
  return useRestaurantMutation(
    (payload: Parameters<typeof api.menu.create>[0]) => api.menu.create(payload),
    { invalidate: [queryKeys.menu] },
  )
}

export function useUploadMenuImageMutation() {
  return useRestaurantMutation(
    ({ id, file }: { id: number; file: File }) => api.menu.uploadImage(id, file),
    { invalidate: [queryKeys.menu] },
  )
}

export function useDeleteMenuImageMutation() {
  return useRestaurantMutation(
    (id: number) => api.menu.deleteImage(id),
    { invalidate: [queryKeys.menu] },
  )
}

export function useCreateCategoryMutation() {
  return useRestaurantMutation(
    (payload: { nom: string }) => api.categories.create(payload),
    { invalidate: [queryKeys.categories, queryKeys.menu] },
  )
}

export function useCreateTableMutation() {
  return useRestaurantMutation(
    (payload: Parameters<typeof api.tables.create>[0]) => api.tables.create(payload),
    { invalidate: [queryKeys.tables, queryKeys.orders] },
  )
}

export function useUpdateTableMutation() {
  return useRestaurantMutation(
    ({ id, payload }: { id: number; payload: Parameters<typeof api.tables.update>[1] }) =>
      api.tables.update(id, payload),
    { invalidate: [queryKeys.tables, queryKeys.orders] },
  )
}

export function useRemoveTableMutation() {
  return useRestaurantMutation(
    (id: number) => api.tables.remove(id),
    { invalidate: [queryKeys.tables, queryKeys.orders] },
  )
}

export function useValidateUserMutation() {
  return useRestaurantMutation(
    ({ id, role }: { id: number; role: Role }) => api.users.validate(id, role),
    { invalidate: [queryKeys.users] },
  )
}

export function useUpdateUserMutation() {
  return useRestaurantMutation(
    ({ id, payload }: { id: number; payload: { status?: AccountStatus; name?: string; login?: string; role?: Role } }) =>
      api.users.update(id, payload),
    { invalidate: [queryKeys.users] },
  )
}

export function useRemoveUserMutation() {
  return useRestaurantMutation(
    (id: number) => api.users.remove(id),
    { invalidate: [queryKeys.users] },
  )
}

export function useResetUserPasswordMutation() {
  return useRestaurantMutation(
    ({ id, password }: { id: number; password: string }) => api.users.resetPassword(id, password),
    { invalidate: [queryKeys.users] },
  )
}

/** Préfixe de clé utilisé pour cibler toutes les factures (débarras ciblé). */
export const billQueryKeyPrefix = ["bill"] as const
