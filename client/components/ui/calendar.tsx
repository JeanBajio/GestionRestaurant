import * as React from "react"
import { DayPicker } from "react-day-picker"
import { fr } from "react-day-picker/locale/fr"
import "react-day-picker/style.css"
import { cn } from "@/lib/utils"

export type CalendarProps = React.ComponentProps<typeof DayPicker>

/** Calendrier shadcn basé sur react-day-picker, localisé en français. */
function Calendar({ className, classNames, showOutsideDays = true, locale = fr, ...props }: CalendarProps) {
  return (
    <DayPicker
      locale={locale}
      showOutsideDays={showOutsideDays}
      className={cn("rdp-panel p-3", className)}
      classNames={{
        months: "flex flex-col gap-3",
        month: "space-y-3",
        month_caption: "flex h-8 items-center justify-center text-sm font-semibold text-foreground",
        nav: "absolute inset-x-0 top-0 flex items-center justify-between",
        button_previous:
          "inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40",
        button_next:
          "inline-flex size-8 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-40",
        weekday: "text-[0.7rem] font-medium uppercase tracking-wide text-muted-foreground",
        day: "size-8 p-0 text-center text-sm",
        day_button:
          "inline-flex size-8 items-center justify-center rounded-lg text-sm transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
        selected: "rdp-selected",
        today: "font-bold text-primary",
        outside: "text-muted-foreground/50",
        ...classNames,
      }}
      {...props}
    />
  )
}

export { Calendar }
