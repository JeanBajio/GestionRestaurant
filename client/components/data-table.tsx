import { useEffect, useMemo, type ReactNode } from "react"
import {
  columnFilteringFeature,
  constructFilterFn,
  createFilteredRowModel,
  createPaginatedRowModel,
  createSortedRowModel,
  filterFn_equalsString,
  filterFn_includesString,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  sortFn_alphanumeric,
  sortFn_text,
  tableFeatures,
  useTable,
  type ColumnDef,
  type PaginationState,
  type RowData,
  type SortingState,
  type Table as TableInstance,
} from "@tanstack/react-table"
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  RotateCcw,
  Search,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { DatePicker } from "@/components/ui/date-picker"
import { useTableUrlState } from "@/lib/use-table-url-state"
import type { TableFilterValues, TableUiState } from "@/lib/table-store"
import { cn } from "@/lib/utils"

/** Filtre date exact : la valeur est une date ISO (`AAAA-MM-JJ`). */
const filterFn_dateIs = constructFilterFn({
  autoRemove: (value) => !value,
  filter: (dataValue, filterValue) => {
    if (!filterValue) return true
    if (!dataValue) return false
    const date = new Date(dataValue as string | number)
    if (Number.isNaN(date.getTime())) return false
    const local = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
    return local.toISOString().slice(0, 10) === String(filterValue)
  },
})

/**
 * Fonctionnalités TanStack Table partagées par tous les tableaux de
 * l'application : tri, filtres, filtre global et pagination côté client.
 */
export const dataTableFeatures = tableFeatures({
  columnFilteringFeature,
  globalFilteringFeature,
  rowPaginationFeature,
  rowSortingFeature,
  filteredRowModel: createFilteredRowModel(),
  paginatedRowModel: createPaginatedRowModel(),
  sortedRowModel: createSortedRowModel(),
  filterFns: {
    includesString: filterFn_includesString,
    equalsString: filterFn_equalsString,
    dateIs: filterFn_dateIs,
  },
  sortFns: {
    alphanumeric: sortFn_alphanumeric,
    text: sortFn_text,
  },
})

export type DataTableColumn<TData extends RowData> = ColumnDef<typeof dataTableFeatures, TData, any>

export type DataTableFilterOption = { value: string; label: string }

export type DataTableFilterDef =
  | {
      id: string
      label: string
      type: "select"
      options: DataTableFilterOption[]
    }
  | {
      id: string
      label: string
      type: "date"
    }

type DataTableProps<TData extends RowData> = {
  /** Identifiant unique : sert de clé Zustand et de préfixe d'URL. */
  tableId: string
  data: TData[]
  columns: DataTableColumn<TData>[]
  searchPlaceholder?: string
  emptyMessage?: string
  initialPageSize?: number
  pageSizeOptions?: number[]
  initialSorting?: SortingState
  enableGlobalFilter?: boolean
  /** Filtres complets rendus dans la barre de filtres. */
  filters?: DataTableFilterDef[]
  /** Actions additionnelles dans la barre d'outils (export, etc.). */
  toolbar?: ReactNode
  /** Affiche des lignes squelettes pendant un chargement. */
  loading?: boolean
  className?: string
}

const DEFAULT_PAGE_SIZES = [5, 10, 20, 50]

export function DataTable<TData extends RowData>({
  tableId,
  data,
  columns,
  searchPlaceholder = "Rechercher…",
  emptyMessage = "Aucun résultat.",
  initialPageSize = 10,
  pageSizeOptions = DEFAULT_PAGE_SIZES,
  initialSorting = [],
  enableGlobalFilter = true,
  filters = [],
  toolbar,
  loading = false,
  className = "",
}: DataTableProps<TData>) {
  const sortingKey = JSON.stringify(initialSorting)

  const defaults = useMemo<TableUiState>(() => ({
    search: "",
    pageIndex: 0,
    pageSize: initialPageSize,
    sorting: initialSorting,
    filters: {},
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [initialPageSize, sortingKey])

  const { state, update, reset } = useTableUrlState(tableId, defaults)

  const columnFilters = useMemo(
    () => Object.entries(state.filters)
      .filter(([, value]) => Boolean(value))
      .map(([id, value]) => ({ id, value })),
    [state.filters],
  )

  const pagination: PaginationState = {
    pageIndex: state.pageIndex,
    pageSize: state.pageSize,
  }

  const setSorting = (updater: SortingState | ((old: SortingState) => SortingState)) => {
    const next = typeof updater === "function" ? updater(state.sorting) : updater
    update({ sorting: next })
  }

  const setPagination = (updater: PaginationState | ((old: PaginationState) => PaginationState)) => {
    const current = { pageIndex: state.pageIndex, pageSize: state.pageSize }
    const next = typeof updater === "function" ? updater(current) : updater
    update({ pageIndex: next.pageIndex, pageSize: next.pageSize })
  }

  const table = useTable({
    features: dataTableFeatures,
    data,
    columns,
    state: {
      sorting: state.sorting,
      columnFilters,
      globalFilter: state.search,
      pagination,
    },
    onSortingChange: setSorting,
    onPaginationChange: setPagination,
    enableGlobalFilter,
    globalFilterFn: "includesString",
    autoResetPageIndex: false,
  })

  const pageCount = Math.max(1, table.getPageCount())
  const pageIndex = Math.min(state.pageIndex, pageCount - 1)
  const totalRows = table.getPrePaginatedRowModel().rows.length
  const rangeStart = totalRows === 0 ? 0 : pageIndex * state.pageSize + 1
  const rangeEnd = Math.min(totalRows, (pageIndex + 1) * state.pageSize)

  useEffect(() => {
    if (state.pageIndex > pageCount - 1) {
      update({ pageIndex: pageCount - 1 })
    }
  }, [pageCount, state.pageIndex, update])

  const pageNumbers = useMemo(() => {
    const visible = Math.min(5, pageCount)
    const start = Math.max(0, Math.min(pageIndex - 2, pageCount - visible))
    return Array.from({ length: visible }, (_, index) => start + index)
  }, [pageCount, pageIndex])

  const activeFilters = filters.filter((filter) => Boolean(state.filters[filter.id]))
  const hasActiveState = Boolean(state.search) || activeFilters.length > 0

  const setFilter = (filterId: string, value: string | undefined) => {
    const nextFilters: TableFilterValues = { ...state.filters }
    if (value) nextFilters[filterId] = value
    else delete nextFilters[filterId]
    update({ filters: nextFilters, pageIndex: 0 })
  }

  const resetAll = () => reset()

  return (
    <div className={cn("data-table flex min-w-0 flex-col gap-4", className)} aria-busy={loading || undefined}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2.5">
          {enableGlobalFilter && (
            <div className="relative min-w-[240px] flex-1 sm:max-w-md">
              <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={state.search}
                onChange={(event) => update({ search: event.target.value, pageIndex: 0 })}
                placeholder={searchPlaceholder}
                aria-label={searchPlaceholder}
                className="pl-9"
              />
            </div>
          )}
          {toolbar}
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs whitespace-nowrap text-muted-foreground">
            {loading ? "Chargement…" : `${totalRows} résultat${totalRows > 1 ? "s" : ""}`}
          </span>
          {hasActiveState && (
            <Button type="button" variant="outline" size="sm" onClick={resetAll}>
              <RotateCcw />
              Réinitialiser
            </Button>
          )}
        </div>
      </div>

      {filters.length > 0 && (
        <div className="flex flex-wrap items-end gap-3 rounded-xl border border-border bg-muted/40 p-3">
          {filters.map((filter) => {
            const value = state.filters[filter.id] ?? ""

            if (filter.type === "select") {
              return (
                <label key={filter.id} className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto sm:min-w-[9.5rem]">
                  {filter.label}
                  <Select value={value} onChange={(event) => setFilter(filter.id, event.target.value)} aria-label={`Filtrer par ${filter.label.toLowerCase()}`}>
                    <option value="">Tous</option>
                    {filter.options.map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </Select>
                </label>
              )
            }

            const selectedDate = value

            return (
              <div key={filter.id} className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto">
                {filter.label}
                <DatePicker
                  value={selectedDate}
                  onChange={(next) => setFilter(filter.id, next || undefined)}
                  ariaLabel={`Filtrer par ${filter.label.toLowerCase()}`}
                />
              </div>
            )
          })}
        </div>
      )}

      {activeFilters.length > 0 && (
        <div className="sr-only" aria-live="polite">
          {activeFilters.length} filtre{activeFilters.length > 1 ? "s" : ""} actif{activeFilters.length > 1 ? "s" : ""}
        </div>
      )}

      <div className="table-wrap min-w-0 overflow-x-auto rounded-xl border border-border">
        <table className="data-table-grid w-full border-collapse whitespace-nowrap">
          <thead>
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const sorted = header.column.getIsSorted()
                  return (
                    <th key={header.id}>
                      {header.isPlaceholder ? null : header.column.getCanSort() ? (
                        <button
                          type="button"
                          className="data-table-sort"
                          onClick={header.column.getToggleSortingHandler()}
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? (
                            <ArrowUp aria-hidden="true" />
                          ) : sorted === "desc" ? (
                            <ArrowDown aria-hidden="true" />
                          ) : (
                            <ArrowUpDown aria-hidden="true" />
                          )}
                        </button>
                      ) : (
                        <span className="data-table-heading"><table.FlexRender header={header} /></span>
                      )}
                    </th>
                  )
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: Math.min(state.pageSize, 6) }).map((_, rowIndex) => (
                <tr key={`skeleton-${rowIndex}`} className="skeleton-row">
                  {table.getAllColumns().map((column, columnIndex) => (
                    <td key={column.id}>
                      <Skeleton className={cn("h-3", columnIndex === 0 ? "w-20" : "w-full max-w-28")} />
                    </td>
                  ))}
                </tr>
              ))
            ) : table.getRowModel().rows.length ? (
              table.getRowModel().rows.map((row) => (
                <tr key={row.id}>
                  {row.getAllCells().map((cell) => (
                    <td key={cell.id}>
                      <table.FlexRender cell={cell} />
                    </td>
                  ))}
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={table.getAllColumns().length} className="data-table-empty">{emptyMessage}</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="flex flex-col items-stretch justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span>Lignes par page</span>
          <Select
            value={String(state.pageSize)}
            onChange={(event) => update({ pageSize: Number(event.target.value), pageIndex: 0 })}
            aria-label="Nombre de lignes par page"
            className="w-20"
          >
            {pageSizeOptions.map((size) => (
              <option key={size} value={size}>{size}</option>
            ))}
          </Select>
        </div>

        <span className="text-xs text-muted-foreground">
          {loading ? "—" : `${rangeStart}–${rangeEnd} sur ${totalRows}`}
        </span>

        <div className="flex flex-wrap items-center justify-center gap-1" role="group" aria-label="Pagination">
          <Button type="button" variant="outline" size="icon-sm" onClick={() => table.firstPage()} disabled={!table.getCanPreviousPage()} aria-label="Première page" title="Première page">
            <ChevronsLeft />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => table.previousPage()} disabled={!table.getCanPreviousPage()} aria-label="Page précédente" title="Page précédente">
            <ChevronLeft />
          </Button>
          {pageNumbers.map((page) => (
            <Button
              type="button"
              key={page}
              variant={page === pageIndex ? "default" : "outline"}
              size="icon-sm"
              onClick={() => table.setPageIndex(page)}
              aria-label={`Page ${page + 1}`}
              title={`Page ${page + 1}`}
              aria-current={page === pageIndex ? "page" : undefined}
            >
              {page + 1}
            </Button>
          ))}
          <Button type="button" variant="outline" size="icon-sm" onClick={() => table.nextPage()} disabled={!table.getCanNextPage()} aria-label="Page suivante" title="Page suivante">
            <ChevronRight />
          </Button>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => table.lastPage()} disabled={!table.getCanLastPage()} aria-label="Dernière page" title="Dernière page">
            <ChevronsRight />
          </Button>
        </div>
      </div>
    </div>
  )
}

export type { TableInstance as DataTableInstance }
