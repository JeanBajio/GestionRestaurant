import { useMemo } from "react"
import { CalendarRange, RotateCcw } from "lucide-react"
import { Button } from "@/components/ui/button"
import { DatePicker, toIsoDate } from "@/components/ui/date-picker"
import { Select } from "@/components/ui/select"
import { statusInfo, type Table } from "@/lib/api"
import type { HistoryFilters, HistoryTab } from "@/lib/history-filters"

type QuickRange = { id: string; label: string; from: string; to: string }

function quickRanges(): QuickRange[] {
  const today = new Date()
  const todayIso = toIsoDate(today)
  const weekAgo = toIsoDate(new Date(today.getTime() - 6 * 24 * 60 * 60 * 1000))
  const monthStart = `${todayIso.slice(0, 8)}01`
  const yearStart = `${todayIso.slice(0, 5)}01-01`
  return [
    { id: "today", label: "Aujourd’hui", from: todayIso, to: todayIso },
    { id: "week", label: "7 derniers jours", from: weekAgo, to: todayIso },
    { id: "month", label: "Ce mois-ci", from: monthStart, to: todayIso },
    { id: "year", label: "Cette année", from: yearStart, to: todayIso },
  ]
}

type HistoryFilterBarProps = {
  tab: HistoryTab
  filters: HistoryFilters
  tables: Table[]
  onChange: (patch: Partial<HistoryFilters>) => void
  onReset: () => void
}

/**
 * Barre de filtres complète de l'historique : période libre, raccourcis de
 * période, table et statut (commandes ou paiements). Tous les filtres sont
 * répercutés dans l'URL, donc partageables et restaurables.
 */
export function HistoryFilterBar({ tab, filters, tables, onChange, onReset }: HistoryFilterBarProps) {
  const ranges = useMemo(quickRanges, [])
  const activeRange = ranges.find((range) => range.from === filters.from && range.to === filters.to)

  const statusOptions =
    tab === "Commandes"
      ? Object.entries(statusInfo).map(([value, info]) => ({ value, label: info.label }))
      : [
          { value: "valide", label: "Validé" },
          { value: "annule", label: "Annulé" },
        ]

  const activeCount = [filters.from || filters.to, filters.table, filters.statut].filter(Boolean).length

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border bg-muted/40 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase">
          <CalendarRange className="size-3.5" aria-hidden="true" />
          Période rapide
        </span>
        <div className="flex flex-wrap gap-1.5">
          {ranges.map((range) => (
            <Button
              key={range.id}
              type="button"
              size="sm"
              variant={activeRange?.id === range.id ? "default" : "outline"}
              aria-pressed={activeRange?.id === range.id}
              onClick={() => onChange({ from: range.from, to: range.to })}
            >
              {range.label}
            </Button>
          ))}
        </div>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <div className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto">
          Du
          <DatePicker
            value={filters.from}
            onChange={(from) => onChange({ from })}
            placeholder="Date de début"
            ariaLabel="Filtrer à partir du"
          />
        </div>
        <div className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto">
          Au
          <DatePicker
            value={filters.to}
            onChange={(to) => onChange({ to })}
            placeholder="Date de fin"
            ariaLabel="Filtrer jusqu’au"
          />
        </div>
        <label className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto sm:min-w-[11rem]">
          Table
          <Select
            value={filters.table}
            onChange={(event) => onChange({ table: event.target.value })}
            aria-label="Filtrer par table"
          >
            <option value="">Toutes les tables</option>
            {tables.map((entry) => (
              <option key={entry.id} value={String(entry.id)}>
                Table {entry.number}
              </option>
            ))}
          </Select>
        </label>
        <label className="flex w-full flex-col gap-1.5 text-[0.7rem] font-semibold tracking-wide text-muted-foreground uppercase sm:w-auto sm:min-w-[11rem]">
          Statut
          <Select
            value={filters.statut}
            onChange={(event) => onChange({ statut: event.target.value })}
            aria-label="Filtrer par statut"
          >
            <option value="">Tous les statuts</option>
            {statusOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </Select>
        </label>
        <div className="flex flex-1 items-center justify-end gap-2">
          {activeCount > 0 && (
            <Button type="button" variant="outline" size="sm" onClick={onReset}>
              <RotateCcw />
              Réinitialiser les filtres
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
