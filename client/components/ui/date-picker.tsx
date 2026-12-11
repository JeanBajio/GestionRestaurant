import * as React from "react"
import { CalendarDays, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { CalendarSkeleton } from "@/components/ui/skeleton"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { cn } from "@/lib/utils"

// react-day-picker est chargé uniquement à l'ouverture du sélecteur.
const Calendar = React.lazy(() =>
  import("@/components/ui/calendar").then((module) => ({ default: module.Calendar })),
)

/** Convertit une date locale en chaîne ISO `AAAA-MM-JJ` sans décalage UTC. */
export function toIsoDate(date: Date) {
  const copy = new Date(date.getTime() - date.getTimezoneOffset() * 60_000)
  return copy.toISOString().slice(0, 10)
}

/** Convertit une chaîne ISO `AAAA-MM-JJ` en date locale. */
export function fromIsoDate(value: string) {
  if (!value) return undefined
  const date = new Date(`${value}T00:00:00`)
  return Number.isNaN(date.getTime()) ? undefined : date
}

export function formatIsoDate(value: string) {
  const date = fromIsoDate(value)
  return date ? date.toLocaleDateString("fr-FR") : ""
}

type DatePickerProps = {
  /** Valeur ISO `AAAA-MM-JJ`. */
  value: string
  onChange: (value: string) => void
  placeholder?: string
  ariaLabel: string
  clearable?: boolean
  className?: string
  disabled?: boolean
}

/**
 * Sélecteur de date unique basé sur shadcn (Popover + Calendar), localisé en
 * français et partagé par tous les filtres de l'application.
 */
export function DatePicker({
  value,
  onChange,
  placeholder = "Choisir une date",
  ariaLabel,
  clearable = true,
  className,
  disabled,
}: DatePickerProps) {
  const [open, setOpen] = React.useState(false)
  const selected = fromIsoDate(value)

  return (
    <div className={cn("flex items-center gap-1", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger
          render={
            <Button
              type="button"
              variant="outline"
              disabled={disabled}
              aria-label={ariaLabel}
              className="h-9 min-w-[10.5rem] flex-1 justify-start gap-2 px-3 font-normal"
            >
              <CalendarDays />
              <span className={cn("truncate", !value && "text-muted-foreground")}>
                {value ? formatIsoDate(value) : placeholder}
              </span>
            </Button>
          }
        />
        <PopoverContent>
          <React.Suspense fallback={<CalendarSkeleton />}>
            <Calendar
              mode="single"
              selected={selected}
              defaultMonth={selected}
              onSelect={(date) => {
                onChange(date ? toIsoDate(date) : "")
                if (date) setOpen(false)
              }}
            />
          </React.Suspense>
        </PopoverContent>
      </Popover>
      {clearable && value && (
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={() => onChange("")}
          aria-label={`Effacer : ${ariaLabel}`}
        >
          <X />
        </Button>
      )}
    </div>
  )
}
