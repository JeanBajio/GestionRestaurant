import type { CSSProperties } from "react"
import { cn } from "@/lib/utils"

type SkeletonProps = {
  className?: string
  style?: CSSProperties
}

/**
 * Bloc de chargement animé (shimmer) utilisé pour occuper la place exacte du
 * contenu à venir. `aria-hidden` évite de polluer les lecteurs d'écran : les
 * conteneurs qui l'utilisent portent l'état `aria-busy`.
 */
export function Skeleton({ className, style }: SkeletonProps) {
  return <span aria-hidden="true" className={cn("skeleton", className)} style={style} />
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <span aria-hidden="true" className={cn("skeleton-text", className)}>
      {Array.from({ length: lines }).map((_, index) => (
        <Skeleton key={index} className={cn("skeleton-line", index === lines - 1 && "w-2/3")} />
      ))}
    </span>
  )
}

function HeadingSkeleton() {
  return (
    <div className="page-heading" aria-hidden="true">
      <div className="flex flex-col gap-2.5">
        <Skeleton className="h-2.5 w-28" />
        <Skeleton className="h-8 w-56 max-w-full" />
        <Skeleton className="h-3 w-72 max-w-full" />
      </div>
      <Skeleton className="h-10 w-32" />
    </div>
  )
}

function PanelHeadingSkeleton({ action = false }: { action?: boolean }) {
  return (
    <div className="panel-heading" aria-hidden="true">
      <div className="flex flex-col gap-2">
        <Skeleton className="h-4 w-36" />
        <Skeleton className="h-2.5 w-48" />
      </div>
      {action ? <Skeleton className="h-8 w-24" /> : null}
    </div>
  )
}

function TableSkeleton({ rows = 5, columns = 5 }: { rows?: number; columns?: number }) {
  return (
    <div className="skeleton-table" aria-hidden="true">
      <div className="skeleton-table-head" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
        {Array.from({ length: columns }).map((_, index) => (
          <Skeleton key={index} className="h-2.5 w-full max-w-24" />
        ))}
      </div>
      {Array.from({ length: rows }).map((_, row) => (
        <div className="skeleton-table-row" key={row} style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
          {Array.from({ length: columns }).map((_, column) => (
            <Skeleton key={column} className={cn("h-3", column === 0 ? "w-20" : "w-full max-w-28")} />
          ))}
        </div>
      ))}
    </div>
  )
}

function MetricSkeletons({ count = 4 }: { count?: number }) {
  return (
    <div className="metric-grid" aria-hidden="true">
      {Array.from({ length: count }).map((_, index) => (
        <div className="panel metric" key={index}>
          <Skeleton className="size-9 rounded-[10px]" />
          <Skeleton className="h-2.5 w-28" />
          <Skeleton className="h-6 w-24" />
          <Skeleton className="h-2.5 w-20" />
        </div>
      ))}
    </div>
  )
}

function TablePageSkeleton({ rows = 6, withFilters = true }: { rows?: number; withFilters?: boolean }) {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <section className="panel">
        {withFilters ? (
          <div className="flex flex-col gap-3" aria-hidden="true">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Skeleton className="h-9 w-full max-w-sm rounded-lg" />
              <Skeleton className="h-3 w-24" />
            </div>
            <div className="flex flex-wrap gap-3 rounded-xl border border-border bg-muted/40 p-3">
              {Array.from({ length: 3 }).map((_, index) => (
                <div className="flex flex-col gap-1.5" key={index}>
                  <Skeleton className="h-2.5 w-16" />
                  <Skeleton className="h-9 w-40 rounded-lg" />
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div className="mt-4">
          <TableSkeleton rows={rows} columns={6} />
        </div>
      </section>
    </div>
  )
}

function DashboardSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <MetricSkeletons />
      <div className="dashboard-grid">
        <section className="panel">
          <PanelHeadingSkeleton action />
          <TableSkeleton rows={5} columns={5} />
        </section>
        <section className="panel">
          <PanelHeadingSkeleton action />
          <div className="flex flex-col gap-3.5" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <div className="flex items-center gap-3 border-t border-border pt-3.5" key={index}>
                <Skeleton className="size-4 rounded-md" />
                <Skeleton className="h-3 w-32 flex-1" />
                <Skeleton className="h-3 w-4" />
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}

function RoomSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <div className="room-layout">
        <div className="room-main">
          <section className="panel">
            <PanelHeadingSkeleton action />
            <div className="table-grid" aria-hidden="true">
              {Array.from({ length: 8 }).map((_, index) => (
                <Skeleton className="h-[94px] rounded-[11px]" key={index} />
              ))}
            </div>
          </section>
          <section className="panel">
            <PanelHeadingSkeleton />
            <div className="flex gap-2" aria-hidden="true">
              {Array.from({ length: 5 }).map((_, index) => (
                <Skeleton className="h-8 w-20 rounded-lg" key={index} />
              ))}
            </div>
            <div className="menu-grid" aria-hidden="true">
              {Array.from({ length: 4 }).map((_, index) => (
                <div className="menu-item" key={index}>
                  <Skeleton className="h-[107px] w-full rounded-none" />
                  <div className="flex flex-col gap-2 p-2.5">
                    <Skeleton className="h-3 w-32" />
                    <Skeleton className="h-2.5 w-full max-w-40" />
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
        <aside className="order-sidebar">
          <section className="panel">
            <PanelHeadingSkeleton action />
            <div className="flex flex-col gap-3" aria-hidden="true">
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton className="h-11 w-full" key={index} />
              ))}
            </div>
            <Skeleton className="mt-4 h-12 w-full rounded-lg" />
          </section>
        </aside>
      </div>
    </div>
  )
}

function KitchenSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <Skeleton className="mb-4 h-14 w-full rounded-[11px]" />
      <div className="kitchen-board" aria-hidden="true">
        {Array.from({ length: 4 }).map((_, column) => (
          <div className="kitchen-column" key={column}>
            <div className="flex items-center gap-2 pb-3">
              <Skeleton className="size-2 rounded-full" />
              <Skeleton className="h-3 w-24" />
            </div>
            {Array.from({ length: column === 0 ? 2 : 1 }).map((_, card) => (
              <div className="panel kitchen-card" key={card}>
                <div className="flex flex-col gap-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-36" />
                </div>
                <div className="mt-3 flex flex-col gap-2">
                  <Skeleton className="h-2.5 w-full" />
                  <Skeleton className="h-2.5 w-4/5" />
                </div>
                <Skeleton className="mt-3 h-10 w-full rounded-lg" />
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

function CashSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <div className="cash-layout">
        <section className="panel">
          <PanelHeadingSkeleton />
          <div className="flex flex-col" aria-hidden="true">
            {Array.from({ length: 6 }).map((_, index) => (
              <div className="flex items-center gap-3 border-t border-border py-3" key={index}>
                <Skeleton className="size-9 rounded-lg" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-3 w-24" />
                  <Skeleton className="h-2.5 w-36" />
                </div>
                <Skeleton className="h-3 w-16" />
              </div>
            ))}
          </div>
        </section>
        <section className="panel">
          <PanelHeadingSkeleton action />
          <div className="flex flex-col gap-3" aria-hidden="true">
            {Array.from({ length: 3 }).map((_, index) => (
              <Skeleton className="h-12 w-full" key={index} />
            ))}
          </div>
          <div className="mt-5 flex flex-col gap-2.5" aria-hidden="true">
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-3/4" />
          </div>
          <Skeleton className="mt-4 h-12 w-full rounded-lg" />
        </section>
      </div>
    </div>
  )
}

function RevenueSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <HeadingSkeleton />
      <MetricSkeletons />
      <div className="dashboard-grid">
        <section className="panel chart-panel">
          <PanelHeadingSkeleton />
          <ChartSkeleton />
        </section>
        <section className="panel">
          <PanelHeadingSkeleton />
          <div className="flex flex-col gap-3" aria-hidden="true">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton className="h-10 w-full" key={index} />
            ))}
          </div>
        </section>
      </div>
      <section className="panel">
        <PanelHeadingSkeleton action />
        <TableSkeleton rows={5} columns={5} />
      </section>
    </div>
  )
}

export function ChartSkeleton() {
  return (
    <div className="flex h-full min-h-[250px] items-end gap-2.5 px-2 pt-6" aria-hidden="true">
      {[38, 62, 48, 78, 54, 86, 66, 44, 72, 58].map((height, index) => (
        <Skeleton className="max-w-10 flex-1 rounded-t-md" key={index} style={{ height: `${height}%` }} />
      ))}
    </div>
  )
}

function ReceiptSkeleton() {
  return (
    <div aria-busy="true" aria-live="polite">
      <div className="receipt-actions">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-10 w-36 rounded-lg" />
      </div>
      <div className="receipt-paper">
        <div className="flex flex-col items-center gap-2" aria-hidden="true">
          <Skeleton className="size-9 rounded-xl" />
          <Skeleton className="h-5 w-28" />
          <Skeleton className="h-2.5 w-40" />
        </div>
        <div className="receipt-rule" />
        <div className="flex flex-col items-center gap-2" aria-hidden="true">
          <Skeleton className="h-3 w-40" />
          <Skeleton className="h-3 w-32" />
          <Skeleton className="h-2.5 w-52" />
        </div>
        <div className="receipt-rule dashed" />
        <div className="flex flex-col gap-2.5" aria-hidden="true">
          {Array.from({ length: 6 }).map((_, index) => (
            <Skeleton className="h-2.5 w-full" key={index} />
          ))}
        </div>
        <div className="receipt-rule dashed" />
        <div className="flex flex-col gap-2.5" aria-hidden="true">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton className="h-2.5 w-full" key={index} />
          ))}
        </div>
        <div className="receipt-rule" />
        <div className="flex items-center justify-between gap-3" aria-hidden="true">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-28" />
        </div>
      </div>
    </div>
  )
}

/** Squelette affiché pendant les transitions d'authentification ou le chargement du bundle. */
export function BootSkeleton() {
  return (
    <div className="center-screen" aria-busy="true" aria-live="polite">
      <div className="flex w-[min(100%,360px)] flex-col items-center gap-5">
        <div className="flex items-center gap-2.5" aria-hidden="true">
          <Skeleton className="size-10 rounded-[13px]" />
          <Skeleton className="h-5 w-24" />
        </div>
        <div className="panel w-full">
          <div className="flex flex-col gap-3" aria-hidden="true">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-7 w-40" />
            <Skeleton className="mt-2 h-3 w-full" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
            <Skeleton className="h-10 w-full rounded-lg" />
          </div>
        </div>
      </div>
    </div>
  )
}

export function CalendarSkeleton() {
  return (
    <div className="flex w-[280px] flex-col gap-3 p-3" aria-hidden="true">
      <div className="flex items-center justify-between">
        <Skeleton className="size-8 rounded-lg" />
        <Skeleton className="h-3 w-28" />
        <Skeleton className="size-8 rounded-lg" />
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {Array.from({ length: 35 }).map((_, index) => (
          <Skeleton className="size-8 rounded-lg" key={index} />
        ))}
      </div>
    </div>
  )
}

export type RouteSkeletonVariant =
  | "dashboard"
  | "room"
  | "kitchen"
  | "cash"
  | "revenue"
  | "table"
  | "receipt"

export function RouteSkeleton({ variant }: { variant: RouteSkeletonVariant }) {
  switch (variant) {
    case "dashboard":
      return <DashboardSkeleton />
    case "room":
      return <RoomSkeleton />
    case "kitchen":
      return <KitchenSkeleton />
    case "cash":
      return <CashSkeleton />
    case "revenue":
      return <RevenueSkeleton />
    case "receipt":
      return <ReceiptSkeleton />
    default:
      return <TablePageSkeleton />
  }
}
