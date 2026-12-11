import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip as RechartsTooltip, XAxis, YAxis } from "recharts"
import { formatAr } from "@/lib/api"

export type RevenuePoint = { day: string; value: number }

type RevenueChartProps = {
  data: RevenuePoint[]
}

/**
 * Graphique des recettes, isolé dans son propre chunk : Recharts n'est chargé
 * que lorsque la page Recettes est réellement affichée.
 */
export default function RevenueChart({ data }: RevenueChartProps) {
  return (
    <ResponsiveContainer width="100%" height="100%">
      <BarChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#eee9e2" />
        <XAxis dataKey="day" axisLine={false} tickLine={false} />
        <YAxis axisLine={false} tickLine={false} tickFormatter={(value) => `${Math.round(Number(value) / 1000)}k`} width={42} />
        <RechartsTooltip formatter={(value) => formatAr(Number(value))} />
        <Bar dataKey="value" fill="#bd5d3d" radius={[6, 6, 0, 0]} maxBarSize={42} />
      </BarChart>
    </ResponsiveContainer>
  )
}
