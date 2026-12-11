import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import { create } from "zustand"

export const HISTORY_TABS = ["Commandes", "Paiements"] as const
export type HistoryTab = (typeof HISTORY_TABS)[number]

export type HistoryFilters = {
  tab: HistoryTab
  from: string
  to: string
  table: string
  statut: string
}

export const EMPTY_HISTORY_FILTERS: HistoryFilters = {
  tab: "Commandes",
  from: "",
  to: "",
  table: "",
  statut: "",
}

const DEFAULT_TAB: HistoryTab = "Commandes"
const ORDER_STATUSES = ["envoyee", "recue", "en_preparation", "pret", "servie", "payee", "annulee"]
const PAYMENT_STATUSES = ["valide", "annule"]

const PARAM_KEYS: Record<keyof HistoryFilters, string> = {
  tab: "h_tab",
  from: "h_from",
  to: "h_to",
  table: "h_table",
  statut: "h_statut",
}

type HistoryFilterStore = {
  values: HistoryFilters
  setValues: (values: HistoryFilters) => void
  reset: () => void
}

/** Filtres de l'historique partagés via Zustand et l'URL. */
export const useHistoryFilterStore = create<HistoryFilterStore>((set) => ({
  values: EMPTY_HISTORY_FILTERS,
  setValues(values) {
    set({ values })
  },
  reset() {
    set({ values: EMPTY_HISTORY_FILTERS })
  },
}))

function normalizeTab(value: string | null): HistoryTab {
  return value === "Paiements" ? "Paiements" : DEFAULT_TAB
}

function normalizeFilters(filters: HistoryFilters): HistoryFilters {
  const next = { ...filters }
  // Une plage inversée est automatiquement remise dans le bon ordre : le
  // partage de lien reste donc toujours exploitable côté serveur.
  if (next.from && next.to && next.from > next.to) {
    const from = next.from
    next.from = next.to
    next.to = from
  }
  // Un statut de paiement n'a aucun sens pour les commandes (et inversement) :
  // sans ce nettoyage, le <select> ne correspondrait à aucune option et le
  // filtre invisible renverrait zéro résultat.
  if (next.tab === "Paiements" && next.statut && !PAYMENT_STATUSES.includes(next.statut)) {
    next.statut = ""
  }
  if (next.tab === "Commandes" && next.statut && !ORDER_STATUSES.includes(next.statut)) {
    next.statut = ""
  }
  return next
}

export function useHistoryFiltersUrl() {
  const [searchParams, setSearchParams] = useSearchParams()
  const stored = useHistoryFilterStore((state) => state.values)

  const hasUrlParams = Object.values(PARAM_KEYS).some((key) => searchParams.has(key))

  const values = useMemo<HistoryFilters>(() => {
    if (!hasUrlParams) return stored
    return normalizeFilters({
      tab: normalizeTab(searchParams.get(PARAM_KEYS.tab)),
      from: searchParams.get(PARAM_KEYS.from) ?? "",
      to: searchParams.get(PARAM_KEYS.to) ?? "",
      table: searchParams.get(PARAM_KEYS.table) ?? "",
      statut: searchParams.get(PARAM_KEYS.statut) ?? "",
    })
  }, [hasUrlParams, searchParams, stored])

  const update = useCallback(
    (patch: Partial<HistoryFilters>) => {
      const next = normalizeFilters({ ...values, ...patch })
      useHistoryFilterStore.getState().setValues(next)
      setSearchParams((previous) => {
        const params = new URLSearchParams(previous)
        Object.entries(PARAM_KEYS).forEach(([filterKey, paramKey]) => {
          const value = next[filterKey as keyof HistoryFilters]
          // La valeur par défaut n'encombre pas l'URL : lien plus propre.
          if (value && !(filterKey === "tab" && value === DEFAULT_TAB)) params.set(paramKey, value)
          else params.delete(paramKey)
        })
        return params
      }, { replace: true })
    },
    [setSearchParams, values],
  )

  const reset = useCallback(() => {
    useHistoryFilterStore.getState().reset()
    setSearchParams((previous) => {
      const params = new URLSearchParams(previous)
      Object.values(PARAM_KEYS).forEach((key) => params.delete(key))
      return params
    }, { replace: true })
  }, [setSearchParams])

  return { values, update, reset }
}
