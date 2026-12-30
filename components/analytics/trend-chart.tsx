"use client";

import { useState } from "react";
import { gaDateLabel, niceTicks } from "@/lib/ga-format";

type Day = { date: string; users: number; views: number };

const W = 800;
const H = 260;
const PAD = { l: 44, r: 12, t: 12, b: 28 };
const nf = new Intl.NumberFormat("en-US");

// Page views (area) and visitors (line) on ONE shared axis, with a hover crosshair.
// Colours: --color-accent for views, blue for visitors; identity is also carried by the
// legend and the area-vs-line form, so it never rests on colour alone.
export function TrendChart({ daily }: { daily: Day[] }) {
  const [hover, setHover] = useState<number | null>(null);
  if (daily.length === 0) return <p className="text-sm text-muted">No data yet.</p>;

  const { max, ticks } = niceTicks(Math.max(...daily.map((d) => d.views), 1));
  const iw = W - PAD.l - PAD.r;
  const ih = H - PAD.t - PAD.b;
  const x = (i: number) => PAD.l + (daily.length === 1 ? iw / 2 : (i / (daily.length - 1)) * iw);
  const y = (v: number) => PAD.t + ih - (v / max) * ih;

  const line = (key: "views" | "users") => daily.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d[key]).toFixed(1)}`).join(" ");
  const area = `${line("views")} L${x(daily.length - 1).toFixed(1)},${y(0)} L${x(0).toFixed(1)},${y(0)} Z`;

  const labelEvery = Math.max(1, Math.ceil(daily.length / 7));
  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.round(((px - PAD.l) / iw) * (daily.length - 1));
    setHover(Math.min(daily.length - 1, Math.max(0, i)));
  };
  const h = hover === null ? null : daily[hover];
  const tipLeft = hover === null ? 0 : (x(hover) / W) * 100;

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-muted">
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-accent/70" /> Page views</span>
        <span className="inline-flex items-center gap-1.5"><i className="inline-block h-0.5 w-4 rounded bg-[#4a78d8]" /> Visitors</span>
      </div>
      <div className="relative">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          className="h-auto w-full touch-pan-y"
          role="img"
          aria-label={`Daily page views and visitors, peak ${nf.format(Math.max(...daily.map((d) => d.views)))} views in a day`}
          onPointerMove={onMove}
          onPointerLeave={() => setHover(null)}
        >
          {ticks.map((t) => (
            <g key={t}>
              <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="currentColor" className="text-border" strokeOpacity={t === 0 ? 0.9 : 0.4} strokeWidth={1} />
              <text x={PAD.l - 8} y={y(t) + 4} textAnchor="end" className="fill-muted" fontSize={11}>{nf.format(t)}</text>
            </g>
          ))}
          {daily.map((d, i) => i % labelEvery === 0 && (
            <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="fill-muted" fontSize={11}>{gaDateLabel(d.date)}</text>
          ))}
          <path d={area} className="fill-accent" fillOpacity={0.22} />
          <path d={line("views")} fill="none" className="stroke-accent" strokeWidth={2} strokeLinejoin="round" />
          <path d={line("users")} fill="none" stroke="#4a78d8" strokeWidth={2} strokeLinejoin="round" />
          {hover !== null && h && (
            <g>
              <line x1={x(hover)} x2={x(hover)} y1={PAD.t} y2={PAD.t + ih} stroke="currentColor" className="text-muted" strokeOpacity={0.5} strokeDasharray="3 3" />
              <circle cx={x(hover)} cy={y(h.views)} r={4.5} className="fill-accent stroke-background" strokeWidth={2} />
              <circle cx={x(hover)} cy={y(h.users)} r={4.5} fill="#4a78d8" className="stroke-background" strokeWidth={2} />
            </g>
          )}
        </svg>
        {h && (
          <div
            className="pointer-events-none absolute top-0 z-10 -translate-x-1/2 rounded-lg border border-border bg-background px-3 py-2 text-xs shadow-lg"
            style={{ left: `clamp(70px, ${tipLeft}%, calc(100% - 70px))` }}
          >
            <div className="font-semibold">{gaDateLabel(h.date)}</div>
            <div className="mt-1 flex items-center gap-2"><i className="h-2 w-2 rounded-sm bg-accent" /> {nf.format(h.views)} views</div>
            <div className="flex items-center gap-2"><i className="h-2 w-2 rounded-sm bg-[#4a78d8]" /> {nf.format(h.users)} visitors</div>
          </div>
        )}
      </div>
      <details className="mt-2 text-xs text-muted">
        <summary className="cursor-pointer">View as table</summary>
        <table className="mt-2 w-full max-w-sm">
          <thead><tr className="text-left"><th className="py-1">Day</th><th className="text-right">Views</th><th className="text-right">Visitors</th></tr></thead>
          <tbody>{daily.map((d) => (
            <tr key={d.date}><td className="py-0.5">{gaDateLabel(d.date)}</td><td className="text-right font-data">{nf.format(d.views)}</td><td className="text-right font-data">{nf.format(d.users)}</td></tr>
          ))}</tbody>
        </table>
      </details>
    </div>
  );
}
