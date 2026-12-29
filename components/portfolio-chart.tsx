"use client";

import {
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid,
} from "recharts";
import { formatUsd } from "@/lib/utils";
import { chartDateLabel, spansYears } from "@/lib/portfolio";


export function PortfolioChart({ points }: { points: { date: string; value: number }[] }) {
  if (points.length === 0) return null;
  // Dates are irregular (each card is re-priced on its own schedule), so label by day.
  const years = spansYears(points.map((p) => p.date));
  const data = points.map((p) => ({ date: chartDateLabel(p.date, years), value: p.value / 100 }));
  return (
    <div className="h-56 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 5, right: 8, left: 8, bottom: 0 }}>
          <defs>
            <linearGradient id="pv" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="var(--accent)" stopOpacity={0.4} />
              <stop offset="100%" stopColor="var(--accent)" stopOpacity={0} />
            </linearGradient>
          </defs>
          <CartesianGrid stroke="var(--chart-grid)" vertical={false} />
          <XAxis dataKey="date" tick={{ fontSize: 13, fill: "var(--chart-axis)", fontFamily: "var(--font-data)" }} minTickGap={28} />
          <YAxis tick={{ fontSize: 13, fill: "var(--chart-axis)", fontFamily: "var(--font-sans)" }} width={64} tickFormatter={(v) => formatUsd(v * 100)} />
          <Tooltip
            contentStyle={{ background: "var(--card)", border: "2px solid var(--border)", borderRadius: 0, fontSize: 12 }}
            labelStyle={{ color: "var(--foreground)" }}
            formatter={(v) => [formatUsd(Number(v) * 100), "Est. value"]}
          />
          <Area type="stepAfter" dataKey="value" stroke="var(--accent)" strokeWidth={2} fill="url(#pv)" />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
