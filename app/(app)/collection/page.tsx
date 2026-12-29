import Link from "next/link";
import {
  getTiers, getCardsByTier, getMyHoldings, getCardIndex, getPriceMap, computeTierSummary,
  getPortfolioSeries, getOwnedNonHierarchyCards, getOwnedCardMeta,
} from "@/lib/queries";
import { holdingValue } from "@/lib/analytics";
import { legendArtForCatalog } from "@/lib/legends";
import { catalogLabel } from "@/lib/catalogs";
import { PortfolioChart } from "@/components/portfolio-chart";
import { portfolioChange, chartDateLabel, spansYears } from "@/lib/portfolio";
import { CompletionRing } from "@/components/completion-ring";
import { CollectionGrid } from "@/components/collection-grid";
import { CardThumb } from "@/components/card-thumb";
import { EmptyState } from "@/components/empty-state";
import { Panel } from "@/components/ui/primitives";
import { cn, formatUsd, gradeKey, TIER_COLORS } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function CollectionPage() {
  const [tiers, byTier, holdings, cardIndex] = await Promise.all([
    getTiers(), getCardsByTier(), getMyHoldings(), getCardIndex(),
  ]);
  const priceMap = await getPriceMap([...new Set(holdings.map((h) => h.card_id))]);
  const summary = computeTierSummary(tiers, holdings, cardIndex, priceMap);
  const { series: portfolio, covered, total: pricedTotal } = await getPortfolioSeries(holdings);
  const change = portfolioChange(portfolio);

  const ownedCardIds = new Set(holdings.map((h) => h.card_id));
  const copiesByCard = new Map<string, number>();
  for (const h of holdings) copiesByCard.set(h.card_id, (copiesByCard.get(h.card_id) ?? 0) + 1);
  // Real per-card market value: sum the user's holdings of each card, priced by
  // grade (same lookup priority as computeTierSummary), falling back to catalog value.
  const ownedFlat = tiers.flatMap((t) =>
    (byTier[t.id] ?? [])
      .filter((c) => ownedCardIds.has(c.id))
      .map((c) => {
        const marketValueCents = holdings
          .filter((h) => h.card_id === c.id)
          .reduce((sum, h) => {
            const gk = gradeKey(h.condition_type, h.grading_company, h.grade);
            const unit =
              priceMap.get(`${c.id}|${gk}`) ??
              priceMap.get(`${c.id}|raw`) ??
              (c.catalog_value_cents ?? 0);
            return sum + unit * Math.max(h.quantity, 1);
          }, 0);
        const forTrade = holdings.some((h) => h.card_id === c.id && h.for_trade);
        return { ...c, copies: copiesByCard.get(c.id) ?? 1, marketValueCents, forTrade };
      })
  );
  // Everything the MJ tier grid can't render, grouped by catalog so each gets its
  // own heading instead of being filed under "Jordan Vault" or dropped entirely.
  const ownedOtherCards = await getOwnedNonHierarchyCards([...ownedCardIds]);
  // Same "T" marker the MJ grid and the catalog explorers show.
  const tradeIds = new Set(holdings.filter((h) => h.for_trade).map((h) => h.card_id));
  const otherGroups = Object.entries(
    ownedOtherCards.reduce<Record<string, typeof ownedOtherCards>>((acc, c) => {
      const k = c.catalog ?? "mj-vault";
      (acc[k] ??= []).push(c);
      return acc;
    }, {})
  );
  const totalCards = tiers.reduce((s, t) => s + t.card_count, 0);
  const hierarchyOwned = ownedFlat.length; // distinct hierarchy cards owned (for the 378 completion ring)
  const totalOwned = ownedCardIds.size;
  // Value EVERY holding, not just the MJ hierarchy. This used to sum the tier
  // summary (mj-hierarchy only) while costBasis summed all holdings, so a Kobe or
  // baseball collector saw $0 market value against their real cost and an
  // "unrealized loss" equal to everything they'd ever paid. Same helper /analytics
  // uses, so the two pages now agree.
  const ownedMeta = await getOwnedCardMeta([...ownedCardIds]);
  const totalValue = holdings.reduce((s, h) => s + holdingValue(h, priceMap, ownedMeta), 0);
  const costBasis = holdings.reduce((s, h) => s + (h.purchase_price_cents ?? 0), 0);
  const withCost = holdings.some((h) => h.purchase_price_cents != null);
  const gain = totalValue - costBasis;

  const stat = (label: string, value: string, sub: string, valueCls?: string) => (
    <Panel className="p-4">
      <div className="font-sans text-[9px] uppercase tracking-wide text-muted">{label}</div>
      <div className={cn("mt-1 font-num text-2xl leading-none", valueCls)}>{value}</div>
      <div className="mt-1 text-[11px] text-muted">{sub}</div>
    </Panel>
  );

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h1 className="font-display text-lg uppercase tracking-tight">My Collection</h1>
        <Link href="/collection/import" className="text-sm text-accent hover:underline">Import or export (CSV)</Link>
      </div>

      {totalOwned === 0 ? (
        <EmptyState
          title="Your collection is empty"
          body="Add the cards you own to track tier completion, follow market value, and log grades. Start from either catalog, or import a spreadsheet you already keep."
        />
      ) : (
        <>
          {/* Dashboard header: ring + stats */}
          <div className="mt-6 grid gap-4 lg:grid-cols-[auto_1fr] lg:items-center">
            <Panel className="flex items-center gap-5 p-5">
              <CompletionRing owned={hierarchyOwned} total={totalCards} />
              <div>
                <div className="text-sm font-medium">Hierarchy complete</div>
                <div className="mt-1 text-sm text-muted">{hierarchyOwned} of {totalCards} cards</div>
                {ownedOtherCards.length > 0 && (
                  <div className="mt-1 text-sm text-muted">+ {ownedOtherCards.length} outside the hierarchy</div>
                )}
              </div>
            </Panel>
            <div className="grid gap-3 sm:grid-cols-3">
              {stat("Est. market value", formatUsd(totalValue), "estimated · not advice")}
              {stat("Cost basis", withCost ? formatUsd(costBasis) : "—", "sum of what you paid")}
              {stat(
                "Unrealized gain/loss",
                withCost ? `${gain >= 0 ? "+" : "−"}${formatUsd(Math.abs(gain))}` : "—",
                "market − cost",
                withCost ? (gain >= 0 ? "text-accent" : "text-red-500") : undefined
              )}
            </div>
          </div>

          {portfolio.length > 0 && (
            <Panel className="mt-4 p-4">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <div className="text-xs text-muted">Estimated value over time (current holdings)</div>
                {change && (
                  <div className={cn("font-data text-base", change.delta >= 0 ? "text-accent" : "text-red-500")}>
                    {change.delta >= 0 ? "▲ +" : "▼ −"}{formatUsd(Math.abs(change.delta))} ({change.pct >= 0 ? "+" : "−"}{Math.abs(change.pct * 100).toFixed(1)}%)
                    <span className="ml-1.5 text-xs text-muted">since {chartDateLabel(change.since, spansYears([change.since, portfolio[portfolio.length - 1].date]))}</span>
                  </div>
                )}
              </div>
              <PortfolioChart points={portfolio} />
              <p className="mt-2 text-[11px] text-muted">
                Based on eBay price history for {covered} of {pricedTotal} cards you own; cards without history aren&apos;t in the line. Prices update as cards are re-checked, so this moves slowly.
              </p>
            </Panel>
          )}
        </>
      )}

      {totalOwned > 0 && (
      <>
      {/* Per-tier progress */}
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {summary.map((s) => {
          const c = TIER_COLORS[s.tier_id] ?? TIER_COLORS[4];
          const pct = s.total_cards ? Math.round((s.owned_cards / s.total_cards) * 100) : 0;
          return (
            <Panel key={s.tier_id} className="p-4">
              <div className={cn("font-sans text-[10px] uppercase tracking-wide", c.text)}>Tier {s.tier_id}</div>
              <div className="mt-1 text-sm font-medium">{s.tier_name}</div>
              <div className="mt-2 font-data text-base text-muted">{s.owned_cards} / {s.total_cards}</div>
              <div className="meter mt-2" style={{ ["--meter" as string]: `var(--tier-${s.tier_id})` } as React.CSSProperties}>
                <span style={{ width: `${pct}%` }} />
              </div>
              <div className="mt-2 font-num text-base text-muted">{formatUsd(s.est_value_cents)}</div>
            </Panel>
          );
        })}
      </div>

      {/* Owned cards — modern filter bar + grid/list */}
      {ownedFlat.length > 0 && (
        <CollectionGrid cards={ownedFlat} tiers={tiers.map((t) => ({ id: t.id, name: t.name }))} />
      )}

      {/* Everything outside the MJ hierarchy — one section per catalog */}
      {otherGroups.map(([catalog, cards]) => (
        <section key={catalog} className="mt-10">
          <h2 className="flex items-baseline justify-between border-b border-border/50 pb-2">
            <span className="font-sans text-sm uppercase tracking-wide">{catalogLabel(catalog)}</span>
            <span className="font-data text-base text-muted">{cards.length}</span>
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
            {cards.map((c) => (
              <Link key={c.id} href={`/cards/${c.slug}`} className="group relative">
                <CardThumb
                  card={{
                    name: c.name ?? "",
                    card_number: c.card_number,
                    year: c.year,
                    tier_id: 4,
                    image_url: c.image_url,
                    sets: (c.attributes?.manufacturer as string) ? { name: c.attributes.manufacturer as string } : null,
                  }}
                  placeholderArt={legendArtForCatalog(catalog)}
                  className="transition-transform group-hover:-translate-y-1 border-[var(--gold)]"
                />
                {tradeIds.has(c.id) && (
                  <span className="pointer-events-none absolute left-1 top-1 rounded-full bg-accent px-1.5 text-[9px] font-semibold text-black">T</span>
                )}
              </Link>
            ))}
          </div>
        </section>
      ))}
      </>
      )}
    </div>
  );
}
