import * as React from "react"
import { Tooltip as TooltipPrimitive } from "@base-ui/react/tooltip"
import { cn } from "@/lib/utils"

/**
 * Fournit le délai partagé entre les infobulles voisines. À monter une seule
 * fois au niveau racine de l'application.
 */
export const TooltipProvider = TooltipPrimitive.Provider

type TooltipSide = React.ComponentProps<typeof TooltipPrimitive.Positioner>["side"]
type TooltipAlign = React.ComponentProps<typeof TooltipPrimitive.Positioner>["align"]

type TooltipProps = {
  /** Contenu de l'infobulle (texte court, jamais un élément interactif). */
  label: React.ReactNode
  /** Élément déclencheur : un seul élément React. */
  children: React.ReactElement
  side?: TooltipSide
  align?: TooltipAlign
  sideOffset?: number
  delay?: number
  disabled?: boolean
  className?: string
}

/**
 * Infobulle accessible basée sur Base UI. Elle s'affiche au survol et au
 * focus clavier, et se ferme automatiquement avec `Échap`.
 */
export function Tooltip({
  label,
  children,
  side = "top",
  align = "center",
  sideOffset = 8,
  delay,
  disabled = false,
  className,
}: TooltipProps) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger render={children} delay={delay} disabled={disabled} />
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Positioner side={side} align={align} sideOffset={sideOffset} className="z-[70]">
          <TooltipPrimitive.Popup
            className={cn(
              "tooltip-popup max-w-64 rounded-lg border border-border bg-foreground px-2.5 py-1.5 text-[11px] leading-snug font-medium text-background shadow-lg outline-none transition-opacity duration-150 data-[ending-style]:opacity-0 data-[starting-style]:opacity-0",
              className,
            )}
          >
            {label}
          </TooltipPrimitive.Popup>
        </TooltipPrimitive.Positioner>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  )
}
