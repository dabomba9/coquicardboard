import { shareLabel } from "@/lib/ga-format";

const nf = new Intl.NumberFormat("en-US");

// Ranked horizontal bars: label, proportional bar, value and share of the total.
export function BarList({
  title, valueLabel, rows, mono,
}: { title: string; valueLabel: string; rows: { label: string; value: number; extra?: React.ReactNode }[]; mono?: boolean }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  const total = rows.reduce((s, r) => s + r.value, 0);
  return (
    <section className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm uppercase tracking-tight">{title}</h2>
        <span className="font-sans text-[10px] uppercase tracking-wide text-muted">{valueLabel}</span>
      </div>
      {rows.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No data yet.</p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {rows.map((r) => (
            <li key={r.label}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className={mono ? "min-w-0 truncate font-data text-xs" : "min-w-0 truncate"} title={r.label}>{r.label}</span>
                <span className="shrink-0 font-data">
                  {nf.format(r.value)} <span className="text-xs text-muted">{shareLabel(r.value, total)}</span>
                  {r.extra && <span className="ml-2 text-xs">{r.extra}</span>}
                </span>
              </div>
              <div className="mt-1 h-1.5 rounded-full bg-foreground/10" aria-hidden>
                <div className="h-full rounded-full bg-accent/80" style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
