import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { getAnalyticsSummary, readGaConfig, type AnalyticsSummary } from "@/lib/ga-report";
import { formatDuration, gaDateLabel, pctChange } from "@/lib/ga-format";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Analytics · Admin", robots: { index: false, follow: false } };

const RANGES = [7, 28, 90] as const;
const nf = new Intl.NumberFormat("en-US");

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: Promise<{ days?: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdmin(user?.email)) notFound();

  const sp = await searchParams;
  const requested = Number(sp.days);
  const days = (RANGES as readonly number[]).includes(requested) ? requested : 28;

  const cfg = readGaConfig();
  let summary: AnalyticsSummary | null = null;
  let error: string | null = null;
  if (cfg.ok) {
    try {
      summary = await getAnalyticsSummary(cfg.config, days);
    } catch (e) {
      error = e instanceof Error ? e.message : "Couldn't load analytics.";
    }
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <AdminNav current="/admin/analytics" />
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-lg uppercase tracking-tight">Analytics</h1>
          <p className="mt-1 text-sm text-muted">Google Analytics, last {days} days (only admins can see this page).</p>
        </div>
        <div className="flex gap-1 text-sm" role="group" aria-label="Date range">
          {RANGES.map((r) => (
            <Link
              key={r}
              href={`/admin/analytics?days=${r}`}
              aria-current={r === days ? "true" : undefined}
              className={cn("rounded-full border px-3 py-1", r === days ? "border-accent bg-accent/10 font-semibold text-accent" : "border-border text-muted hover:text-foreground")}
            >
              {r} days
            </Link>
          ))}
        </div>
      </div>

      {!cfg.ok && <SetupNotice missing={cfg.missing} />}
      {error && <p role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">{error}</p>}
      {summary && <Dashboard s={summary} />}
    </div>
  );
}

function SetupNotice({ missing }: { missing: string[] }) {
  return (
    <section className="mt-6 rounded-lg border border-border bg-foreground/[0.03] p-5 text-sm leading-relaxed">
      <h2 className="font-semibold">One-time setup needed</h2>
      <p className="mt-1 text-muted">Missing: {missing.join(", ")}. Steps are in docs/analytics-setup.md:</p>
      <ol className="mt-3 list-decimal space-y-1 pl-5 text-muted">
        <li>In Google Cloud, create a project, enable the <em>Google Analytics Data API</em> and create a service account with a JSON key.</li>
        <li>In Google Analytics, open Admin → Property access management and add the service account&apos;s email as a <em>Viewer</em>.</li>
        <li>Set <code>GA_PROPERTY_ID</code> (the numeric property ID) and <code>GA_SERVICE_ACCOUNT_JSON</code> (the key file contents) in Vercel and in .env.local, then reload this page.</li>
      </ol>
    </section>
  );
}

function Delta({ now, before }: { now: number; before: number }) {
  const p = pctChange(now, before);
  if (p === null) return <span className="text-xs text-muted">no earlier data</span>;
  return <span className={cn("text-xs", p >= 0 ? "text-green-400" : "text-red-400")}>{p >= 0 ? "▲" : "▼"} {Math.abs(p)}% vs previous period</span>;
}

function Stat({ label, value, children }: { label: string; value: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <div className="font-sans text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 font-data text-2xl">{value}</div>
      <div className="mt-1">{children}</div>
    </div>
  );
}

function Dashboard({ s }: { s: AnalyticsSummary }) {
  const max = Math.max(1, ...s.daily.map((d) => d.views));
  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat label="Visitors" value={nf.format(s.totals.users)}><Delta now={s.totals.users} before={s.totals.prevUsers} /></Stat>
        <Stat label="Page views" value={nf.format(s.totals.views)}><Delta now={s.totals.views} before={s.totals.prevViews} /></Stat>
        <Stat label="Sessions" value={nf.format(s.totals.sessions)} />
        <Stat label="Avg. session" value={formatDuration(s.totals.avgSessionSeconds)} />
      </div>

      <section className="mt-8" aria-label="Daily page views">
        <h2 className="font-display text-sm uppercase tracking-tight">Page views per day</h2>
        <div className="mt-3 flex h-36 items-end gap-[3px]" role="img" aria-label={`Daily page views, peak ${nf.format(max)}`}>
          {s.daily.map((d) => (
            <div key={d.date} className="group relative flex h-full flex-1 items-end">
              <div className="w-full rounded-sm bg-accent/70 group-hover:bg-accent" style={{ height: `${Math.max(2, (d.views / max) * 100)}%` }} />
              <span className="pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 whitespace-nowrap rounded bg-background px-2 py-1 text-[11px] shadow group-hover:block">
                {gaDateLabel(d.date)}: {nf.format(d.views)} views · {nf.format(d.users)} visitors
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="mt-8 grid gap-8 md:grid-cols-2">
        <Table title="Top pages" head={["Page", "Views", "Visitors"]} rows={s.pages.map((p) => [p.path, nf.format(p.views), nf.format(p.users)])} mono />
        <Table title="Traffic by section" head={["Section", "Views"]} rows={s.sections.slice(0, 12).map((x) => [x.section, nf.format(x.views)])} />
        <Table title="Where visitors come from" head={["Source / medium", "Sessions"]} rows={s.sources.map((x) => [x.source, nf.format(x.sessions)])} />
        <Table title="Countries" head={["Country", "Visitors"]} rows={s.countries.map((x) => [x.country, nf.format(x.users)])} />
      </div>
    </>
  );
}

function Table({ title, head, rows, mono }: { title: string; head: string[]; rows: string[][]; mono?: boolean }) {
  return (
    <section>
      <h2 className="font-display text-sm uppercase tracking-tight">{title}</h2>
      <table className="mt-3 w-full text-sm">
        <thead className="text-left font-sans text-[10px] uppercase tracking-wide text-muted">
          <tr className="border-b border-border/50">
            {head.map((h, i) => <th key={h} className={cn("py-2 pr-3", i > 0 && "text-right")}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 && <tr><td colSpan={head.length} className="py-3 text-muted">No data yet.</td></tr>}
          {rows.map((r, i) => (
            <tr key={i} className="border-b border-border/30">
              {r.map((c, j) => <td key={j} className={cn("py-2 pr-3", j > 0 && "text-right font-data", j === 0 && mono && "break-all font-data text-xs")}>{c}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
