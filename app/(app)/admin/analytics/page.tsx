import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { AdminNav } from "@/components/admin-nav";
import { getAnalyticsSummary, readGaConfig, type AnalyticsSummary } from "@/lib/ga-report";
import { formatDuration, pctChange } from "@/lib/ga-format";
import { cn } from "@/lib/utils";
import { getGrowth } from "@/lib/admin-growth";
import { getCatalogHealth, getPopularCards, type CatalogHealth, type PopularCard } from "@/lib/admin-insights";
import type { GrowthSummary } from "@/lib/growth";
import { TrendChart } from "@/components/analytics/trend-chart";
import { BarList } from "@/components/analytics/bar-list";
import { Sparkline } from "@/components/analytics/sparkline";
import { Accounts, Actions, GoogleSearch } from "@/components/analytics/engagement";
import { LinkBuilder } from "@/components/analytics/link-builder";
import { IgnoreDevice } from "@/components/analytics/ignore-device";
import { getEngagement } from "@/lib/ga-events";
import { getSearchTerms } from "@/lib/search-console";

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

  const [engagement, search] = cfg.ok
    ? await Promise.all([getEngagement(cfg.config, days).catch(() => null), getSearchTerms(cfg.config, days)])
    : [null, null];

  // Signups come from our own database, independent of Google Analytics.
  let growth: GrowthSummary | null = null;
  try { growth = await getGrowth(days); } catch { growth = null; }
  const [health, popular] = await Promise.all([getCatalogHealth().catch(() => null), getPopularCards().catch(() => null)]);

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

      <IgnoreDevice />
      {!cfg.ok && <SetupNotice missing={cfg.missing} />}
      {error && <p role="alert" className="mt-6 rounded-lg border border-red-500/40 bg-red-500/10 p-4 text-sm">{error}</p>}
      {summary && <Dashboard s={summary} />}
      {growth && <Growth g={growth} visitors={summary?.totals.users ?? null} />}
      {growth && <Accounts g={growth} />}
      {engagement && summary && <Actions e={engagement} visitors={summary.totals.users} />}
      {search && <GoogleSearch s={search} />}
      {popular && (
        <section className="mt-10 grid gap-4 lg:grid-cols-2" aria-label="Popular cards">
          <PopularList title="Most wanted" empty="No one else has added a want yet." cards={popular.wanted} />
          <PopularList title="Most collected" empty="No one else has added a card yet." cards={popular.owned} />
        </section>
      )}
      {health && <Health rows={health} />}
      <div className="mt-10"><LinkBuilder /></div>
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

function Stat({ label, value, children, spark }: { label: string; value: string; children?: React.ReactNode; spark?: number[] }) {
  return (
    <div className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <div className="font-sans text-[10px] uppercase tracking-wide text-muted">{label}</div>
      <div className="mt-1 font-data text-2xl">{value}</div>
      <div className="mt-1 min-h-4">{children}</div>
      {spark && <Sparkline values={spark} />}
    </div>
  );
}

function Dashboard({ s }: { s: AnalyticsSummary }) {
  const perDay = s.totals.views / Math.max(1, s.daily.length);
  return (
    <>
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Visitors" value={nf.format(s.totals.users)} spark={s.daily.map((d) => d.users)}>
          <Delta now={s.totals.users} before={s.totals.prevUsers} />
        </Stat>
        <Stat label="Page views" value={nf.format(s.totals.views)} spark={s.daily.map((d) => d.views)}>
          <Delta now={s.totals.views} before={s.totals.prevViews} />
        </Stat>
        <Stat label="Sessions" value={nf.format(s.totals.sessions)}>
          <span className="text-xs text-muted">{(s.totals.views / Math.max(1, s.totals.sessions)).toFixed(1)} pages per session</span>
        </Stat>
        <Stat label="Avg. session" value={formatDuration(s.totals.avgSessionSeconds)}>
          <span className="text-xs text-muted">{Math.round(perDay)} views per day</span>
        </Stat>
        <Stat label="eBay clicks" value={nf.format(s.ebay.clicks)}>
          {s.ebay.clicks === 0 && s.ebay.prevClicks === 0 ? (
            <span className="text-xs text-muted">tracked from the next deploy</span>
          ) : (
            <>
              <Delta now={s.ebay.clicks} before={s.ebay.prevClicks} />
              {s.ebay.clickRate !== null && <div className="text-xs text-muted">{(s.ebay.clickRate * 100).toFixed(1)}% of card-page views</div>}
            </>
          )}
        </Stat>
      </div>

      <section className="mt-6 rounded-lg border border-border bg-foreground/[0.03] p-4" aria-label="Traffic over time">
        <h2 className="font-display text-sm uppercase tracking-tight">Traffic over time</h2>
        <div className="mt-3"><TrendChart daily={s.daily} /></div>
      </section>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <BarList
          title="Catalogs compared"
          valueLabel="Hub page views"
          rows={s.catalogs.map((c) => ({
            label: c.label,
            value: c.views,
            extra: c.change === null ? <span className="text-muted">{c.views > 0 ? "new" : ""}</span> : <span className={c.change >= 0 ? "text-green-400" : "text-red-400"}>{c.change >= 0 ? "▲" : "▼"} {Math.abs(c.change)}%</span>,
          }))}
        />
        <TopCards cards={s.topCards} />
        <BarList title="New vs returning" valueLabel="Visitors" rows={s.visitorTypes.map((x) => ({ label: x.type === "new" ? "New" : x.type === "returning" ? "Returning" : x.type, value: x.users }))} />
        <BarList title="Devices" valueLabel="Visitors" rows={s.devices.map((x) => ({ label: x.device.charAt(0).toUpperCase() + x.device.slice(1), value: x.users }))} />
        <BarList title="First page visitors see" valueLabel="Sessions" mono rows={s.landingPages.map((x) => ({ label: x.path, value: x.sessions }))} />
        <BarList title="What people search for" valueLabel="Searches" rows={s.searches.top.map((x) => ({ label: x.term, value: x.count }))} />
        <BarList title="Searches with no results" valueLabel="Searches" rows={s.searches.noResults.map((x) => ({ label: x.term, value: x.count }))} />
        <BarList title="Top pages" valueLabel="Views" mono rows={s.pages.map((p) => ({ label: p.path, value: p.views }))} />
        <BarList title="Traffic by section" valueLabel="Views" rows={s.sections.slice(0, 10).map((x) => ({ label: x.section, value: x.views }))} />
        <BarList title="Where visitors come from" valueLabel="Sessions" rows={s.sources.map((x) => ({ label: x.source, value: x.sessions }))} />
        <BarList title="Countries" valueLabel="Visitors" rows={s.countries.map((x) => ({ label: x.country, value: x.users }))} />
      </div>
    </>
  );
}

function TopCards({ cards }: { cards: AnalyticsSummary["topCards"] }) {
  return (
    <section className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm uppercase tracking-tight">Top cards</h2>
        <span className="font-sans text-[10px] uppercase tracking-wide text-muted">Views · eBay clicks</span>
      </div>
      {cards.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No card page views yet.</p>
      ) : (
        <ol className="mt-3 space-y-2.5">
          {cards.map((c) => (
            <li key={c.slug} className="flex items-start justify-between gap-3 text-sm">
              <div className="min-w-0">
                <Link href={`/cards/${c.slug}`} className="block truncate hover:text-accent" title={c.name}>{c.name}</Link>
                {c.setName && <div className="truncate text-xs text-muted">{c.setName}</div>}
                {c.gaps.length > 0 && <div className="text-xs text-amber-500">{c.gaps.join(" · ")}</div>}
              </div>
              <div className="shrink-0 font-data">
                {nf.format(c.views)}
                <span className="ml-2 text-xs text-muted" title="eBay clicks">{c.clicks > 0 ? `${c.clicks} ↗` : "–"}</span>
              </div>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Growth({ g, visitors }: { g: GrowthSummary; visitors: number | null }) {
  const max = Math.max(1, ...g.buckets.map((b) => Math.max(b.accounts, b.newsletter)));
  const rate = g.accounts.activationRate;
  return (
    <section className="mt-10" aria-label="Signups and activation">
      <h2 className="font-display text-sm uppercase tracking-tight">Signups &amp; activation</h2>
      <p className="mt-1 text-sm text-muted">From your own database, last {g.days} days.</p>
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="New accounts" value={nf.format(g.accounts.inPeriod)}>
          <Delta now={g.accounts.inPeriod} before={g.accounts.prev} />
          <div className="text-xs text-muted">{nf.format(g.accounts.total)} total</div>
        </Stat>
        <Stat label="Newsletter signups" value={nf.format(g.newsletter.inPeriod)}>
          <Delta now={g.newsletter.inPeriod} before={g.newsletter.prev} />
          <div className="text-xs text-muted">{nf.format(g.newsletter.total)} total</div>
        </Stat>
        <Stat label="Activated" value={rate === null ? "–" : `${Math.round(rate * 100)}%`}>
          <span className="text-xs text-muted">{g.accounts.activated} of {g.accounts.inPeriod} new accounts added a card or want</span>
        </Stat>
        <Stat label="Visitor → account" value={visitors && g.accounts.inPeriod ? `${((g.accounts.inPeriod / visitors) * 100).toFixed(1)}%` : "–"}>
          <span className="text-xs text-muted">new accounts per visitor</span>
        </Stat>
      </div>
      <div className="mt-4 rounded-lg border border-border bg-foreground/[0.03] p-4">
        <div className="mb-2 flex flex-wrap items-center gap-4 text-xs text-muted">
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-accent/80" /> Accounts</span>
          <span className="inline-flex items-center gap-1.5"><i className="inline-block h-2.5 w-2.5 rounded-sm bg-[#4a78d8]" /> Newsletter</span>
        </div>
        <div className="flex h-32 items-end gap-2" role="img" aria-label="Signups over time">
          {g.buckets.map((b) => (
            <div key={b.label} className="flex h-full flex-1 flex-col justify-end" title={`${b.label}: ${b.accounts} accounts, ${b.newsletter} newsletter`}>
              <div className="flex flex-1 items-end justify-center gap-[3px]">
                <div className="w-1/2 max-w-6 rounded-t-sm bg-accent/80" style={{ height: `${b.accounts ? Math.max(4, (b.accounts / max) * 100) : 0}%` }} />
                <div className="w-1/2 max-w-6 rounded-t-sm bg-[#4a78d8]" style={{ height: `${b.newsletter ? Math.max(4, (b.newsletter / max) * 100) : 0}%` }} />
              </div>
              <div className="mt-1 truncate text-center text-[10px] text-muted">{b.label}</div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function PopularList({ title, empty, cards }: { title: string; empty: string; cards: PopularCard[] }) {
  return (
    <section className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <div className="flex items-baseline justify-between">
        <h2 className="font-display text-sm uppercase tracking-tight">{title}</h2>
        <span className="font-sans text-[10px] uppercase tracking-wide text-muted">People (not you)</span>
      </div>
      {cards.length === 0 ? (
        <p className="mt-3 text-sm text-muted">{empty}</p>
      ) : (
        <ol className="mt-3 space-y-2">
          {cards.map((c) => (
            <li key={c.slug} className="flex justify-between gap-3 text-sm">
              <Link href={`/cards/${c.slug}`} className="min-w-0 truncate hover:text-accent" title={c.name}>{c.name}</Link>
              <span className="shrink-0 font-data">{c.people}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function Health({ rows }: { rows: CatalogHealth[] }) {
  const gap = (n: number, total: number) =>
    n === 0 ? <span className="text-green-400">✓</span> : <>{nf.format(n)} <span className="text-xs text-muted">({Math.max(1, Math.round((n / total) * 100))}%)</span></>;
  return (
    <section className="mt-10 rounded-lg border border-border bg-foreground/[0.03] p-4" aria-label="Catalog health">
      <h2 className="font-display text-sm uppercase tracking-tight">Catalog health</h2>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="font-sans text-[10px] uppercase tracking-wide text-muted">
            <tr><th className="py-1 text-left font-normal">Catalog</th><th className="text-right font-normal">Cards</th><th className="text-right font-normal">No image</th><th className="text-right font-normal">No price</th></tr>
          </thead>
          <tbody className="font-data">
            {rows.map((r) => (
              <tr key={r.label} className="border-t border-border">
                <td className="py-1.5 font-sans">{r.label}</td>
                <td className="text-right">{nf.format(r.cards)}</td>
                <td className="text-right">{gap(r.noImage, r.cards)}</td>
                <td className="text-right">{gap(r.noPrice, r.cards)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
