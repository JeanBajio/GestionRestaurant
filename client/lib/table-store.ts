import { create } from "zustand"
import type { SortingState } from "@tanstack/react-table"

export type TableFilterValues = Record<string, string | undefined>

export type TableUiState = {
  search: string
  pageIndex: number
  pageSize: number
  sorting: SortingState
  filters: TableFilterValues
}

type TableStore = {
  tables: Record<string, TableUiState>
  setTableState: (id: string, state: TableUiState) => void
  patchTableState: (id: string, patch: Partial<TableUiState>, fallback: TableUiState) => void
  resetTableState: (id: string, fallback: TableUiState) => void
}

/**
 * Store Zustand partagé par tous les tableaux. Chaque tableau possède sa
 * propre clé, ce qui permet de réutiliser le même composant `DataTable`
 * partout sans mélanger les états de recherche / pagination / filtres.
 */
export const useTableStore = create<TableStore>((set) => ({
  tables: {},
  setTableState(id, state) {
    set((store) => ({ tables: { ...store.tables, [id]: state } }))
  },
  patchTableState(id, patch, fallback) {
    set((store) => {
      const current = store.tables[id] ?? fallback
      return { tables: { ...store.tables, [id]: { ...current, ...patch } } }
    })
  },
  resetTableState(id, fallback) {
    set((store) => ({ tables: { ...store.tables, [id]: fallback } }))
  },
}))
