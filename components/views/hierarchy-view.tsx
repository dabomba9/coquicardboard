import type { Metadata } from "next";
import { getTiersCached, getHierarchyCatalog, getMyHoldings, getMyWantCardIds, getCatalogValueMapCached } from "@/lib/queries";
import type { ViewUser } from "@/lib/view-user";
import { HierarchyExplorer, type ExplorerCard } from "@/components/hierarchy-explorer";
import { legendArtForCatalog } from "@/lib/legends";
import { JsonLd } from "@/components/json-ld";
import { collectionJsonLd, faqJsonLd } from "@/lib/structured-data";
import { hierarchyFaq, hierarchyIntro } from "@/lib/hierarchy-copy";
import Link from "next/link";
import { Coqui } from "@/components/mascot/coqui";

export const metadata: Metadata = {
  title: "The Michael Jordan Card Hierarchy",
  description:
    "All 378 essential Michael Jordan cards ranked across four tiers — track what you own, follow live market value, and build a focused collection.",
  alternates: { canonical: "/mj-hierarchy" },
  openGraph: {
    title: "The Michael Jordan Card Hierarchy · Coqui Cardboard",
    description:
      "All 378 essential Michael Jordan cards ranked across four tiers — track what you own, follow live market value, and build a focused collection.",
    url: "/mj-hierarchy",
    type: "website",
  },
};

export async function HierarchyView({ user }: { user: ViewUser }) {

  const [tiers, cards, holdings, wantIds, valueEntries] = await Promise.all([
    getTiersCached(),
    getHierarchyCatalog(),
    user ? getMyHoldings() : Promise.resolve([]),
    user ? getMyWantCardIds() : Promise.resolve(new Set<string>()),
    getCatalogValueMapCached(),
  ]);
  const valueMap = new Map(valueEntries);

  const ownedIds = new Set(holdings.map((h) => h.card_id));
  const tradeIds = new Set(holdings.filter((h) => h.for_trade).map((h) => h.card_id));

  const explorerCards: ExplorerCard[] = cards.map((c) => ({
    id: c.id,
    slug: c.slug,
    name: c.name,
    tier_id: c.tier_id,
    card_number: c.card_number,
    year: c.year,
    set_name: c.sets?.name ?? null,
    set_slug: c.sets?.slug ?? null,
    image_url: c.image_url,
    rarity_rank: c.rarity_rank,
    is_rookie: c.is_rookie,
    is_insert: c.is_insert,
    is_parallel: c.is_parallel,
    serial_numbered: c.serial_numbered,
    value_cents: valueMap.get(c.id) ?? 0,
    owned: ownedIds.has(c.id),
    for_trade: tradeIds.has(c.id),
    wanted: wantIds.has(c.id),
  }));

  const tierCounts = tiers.map((t) => ({ name: t.name, card_count: t.card_count }));
  const faq = hierarchyFaq(cards.length, tierCounts);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={faqJsonLd(faq)} />
      <JsonLd data={collectionJsonLd({ name: "The Michael Jordan Card Hierarchy", description: metadata.description as string, path: "/mj-hierarchy", items: explorerCards.map((c) => ({ name: c.name, slug: c.slug })) })} />
      <div className="flex items-center gap-3">
        <Coqui pose="idle" size={44} aria-label="" />
        <div>
          <h1 className="font-display text-lg uppercase tracking-tight">The Michael Jordan Card Hierarchy: {cards.length} cards in {tiers.length} tiers</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="font-data text-base text-foreground">{cards.length}</span> cards across{" "}
            <span className="font-data text-base text-foreground">{tiers.length}</span> tiers.
            {user ? " Search, filter, and sort your collection." : " Sign in to track what you own."}
          </p>
        </div>
      </div>

      <p className="mt-4 max-w-3xl text-sm leading-relaxed text-muted">{hierarchyIntro(cards.length, tierCounts)}</p>
      <p className="mt-2 text-sm text-muted">
        New to the tiers? Read <Link href="/guides/understanding-the-mj-hierarchy" className="text-accent hover:underline">Understanding the Michael Jordan hierarchy</Link>{" "}
        or see <Link href="/guides/every-tier-1-jordan-card" className="text-accent hover:underline">every Tier 1 Jordan card</Link>.
      </p>

      <div className="mt-6">
        <HierarchyExplorer
          cards={explorerCards}
          tiers={tiers.map((t) => ({ id: t.id, name: t.name, card_count: t.card_count }))}
          signedIn={!!user}
          placeholderArt={legendArtForCatalog("mj-hierarchy")}
        />
      </div>

      <section aria-labelledby="hier-faq" className="mt-12 max-w-3xl">
        <h2 id="hier-faq" className="font-display text-sm uppercase tracking-tight">Questions about the hierarchy</h2>
        <dl className="mt-4 space-y-4">
          {faq.map((f) => (
            <div key={f.q}>
              <dt className="text-sm font-semibold">{f.q}</dt>
              <dd className="mt-1 text-sm leading-relaxed text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
