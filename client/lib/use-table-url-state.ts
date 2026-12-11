import { useCallback, useMemo } from "react"
import { useSearchParams } from "react-router-dom"
import type { SortingState } from "@tanstack/react-table"
import { useTableStore, type TableFilterValues, type TableUiState } from "@/lib/table-store"

const FILTER_PREFIX = "_f_"

function hasTableParams(params: URLSearchParams, tableId: string) {
  const prefix = `${tableId}_`
  for (const key of params.keys()) {
    if (key.startsWith(prefix)) return true
  }
  return false
}

function parseSorting(raw: string | null, fallback: SortingState): SortingState {
  if (!raw) return fallback
  return raw
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean)
    .map((part) => ({
      id: part.startsWith("-") ? part.slice(1) : part,
      desc: part.startsWith("-"),
    }))
}

function serializeSorting(sorting: SortingState) {
  return sorting.map((entry) => `${entry.desc ? "-" : ""}${entry.id}`).join(",")
}

function readFilters(params: URLSearchParams, tableId: string, fallback: TableFilterValues) {
  const filters: TableFilterValues = { ...fallback }
  const prefix = `${tableId}${FILTER_PREFIX}`
  for (const [key, value] of params.entries()) {
    if (key.startsWith(prefix)) filters[key.slice(prefix.length)] = value
  }
  return filters
}

function writeTableParams(
  previous: URLSearchParams,
  tableId: string,
  state: TableUiState,
  defaults: TableUiState,
) {
  const next = new URLSearchParams(previous)
  const prefix = `${tableId}_`

  for (const key of Array.from(next.keys())) {
    if (key.startsWith(prefix)) next.delete(key)
  }

  if (state.search) next.set(`${prefix}q`, state.search)
  if (state.pageIndex > 0) next.set(`${prefix}page`, String(state.pageIndex + 1))
  if (state.pageSize !== defaults.pageSize) next.set(`${prefix}size`, String(state.pageSize))

  const sorting = serializeSorting(state.sorting)
  if (sorting && sorting !== serializeSorting(defaults.sorting)) next.set(`${prefix}sort`, sorting)

  for (const [filterId, value] of Object.entries(state.filters)) {
    if (value) next.set(`${prefix}${FILTER_PREFIX}${filterId}`, value)
  }

  return next
}

function clearTableParams(previous: URLSearchParams, tableId: string) {
  const next = new URLSearchParams(previous)
  const prefix = `${tableId}_`
  for (const key of Array.from(next.keys())) {
    if (key.startsWith(prefix)) next.delete(key)
  }
  return next
}

/**
 * État d'un tableau synchronisé avec :
 * - Zustand (réutilisation entre les rendus / composants) ;
 * - les paramètres d'URL (partage de lien, navigation précédent/suivant).
 *
 * Les paramètres sont préfixés par l'identifiant du tableau (`orders_page`,
 * `orders_q`, `orders_f_statut`, …) pour éviter toute collision lorsqu'une
 * même page affiche plusieurs tableaux.
 */
export function useTableUrlState(
  tableId: string,
  defaults: TableUiState,
): {
  state: TableUiState
  update: (patch: Partial<TableUiState>) => void
  reset: () => void
} {
  const [searchParams, setSearchParams] = useSearchParams()
  const stored = useTableStore((state) => state.tables[tableId])

  const state = useMemo<TableUiState>(() => {
    const base = stored ?? defaults
    if (!hasTableParams(searchParams, tableId)) return base

    const prefix = `${tableId}_`
    const page = Number(searchParams.get(`${prefix}page`))
    const size = Number(searchParams.get(`${prefix}size`))

    return {
      search: searchParams.get(`${prefix}q`) ?? base.search,
      pageIndex: Number.isFinite(page) && page > 0 ? page - 1 : base.pageIndex,
      pageSize: Number.isFinite(size) && size > 0 ? size : base.pageSize,
      sorting: parseSorting(searchParams.get(`${prefix}sort`), base.sorting),
      filters: readFilters(searchParams, tableId, base.filters),
    }
  }, [defaults, searchParams, stored, tableId])

  const update = useCallback(
    (patch: Partial<TableUiState>) => {
      const next: TableUiState = {
        ...state,
        ...patch,
        filters: patch.filters ?? state.filters,
      }
      useTableStore.getState().setTableState(tableId, next)
      setSearchParams((previous) => writeTableParams(previous, tableId, next, defaults), { replace: true })
    },
    [defaults, setSearchParams, state, tableId],
  )

  const reset = useCallback(() => {
    useTableStore.getState().resetTableState(tableId, defaults)
    setSearchParams((previous) => clearTableParams(previous, tableId), { replace: true })
  }, [defaults, setSearchParams, tableId])

  return { state, update, reset }
}
