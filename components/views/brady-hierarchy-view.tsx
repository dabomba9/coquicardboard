import type { Metadata } from "next";
import { getHierarchyCatalog, getMyHoldings, getMyWantCardIds, getCatalogValueMapCached } from "@/lib/queries";
import type { ViewUser } from "@/lib/view-user";
import { HierarchyExplorer, type ExplorerCard } from "@/components/hierarchy-explorer";
import { legendArtForCatalog } from "@/lib/legends";
import { JsonLd } from "@/components/json-ld";
import { collectionJsonLd } from "@/lib/structured-data";
import { Coqui } from "@/components/mascot/coqui";
import { BRADY_TIERS } from "@/data/brady-hierarchy";

export const metadata: Metadata = {
  title: "The Brady Hierarchy — Tom Brady's definitive cards",
  description:
    "Tom Brady's most significant cards ranked across four tiers — from the grails to the foundation. No autographs or one-of-ones. Track what you own and follow live market value.",
  alternates: { canonical: "/brady-hierarchy" },
  openGraph: {
    title: "The Brady Hierarchy · Coqui Cardboard",
    description:
      "Tom Brady's most significant cards ranked across four tiers — the grails, elite chase, collector favorites and the foundation.",
    url: "/brady-hierarchy",
    type: "website",
  },
};

export async function BradyHierarchyView({ user }: { user: ViewUser }) {

  const [cards, holdings, wantIds, valueEntries] = await Promise.all([
    getHierarchyCatalog("brady-hierarchy"),
    user ? getMyHoldings() : Promise.resolve([]),
    user ? getMyWantCardIds() : Promise.resolve(new Set<string>()),
    getCatalogValueMapCached("brady-hierarchy"),
  ]);
  const valueMap = new Map(valueEntries);

  const ownedIds = new Set(holdings.map((h) => h.card_id));
  const tradeIds = new Set(holdings.filter((h) => h.for_trade).map((h) => h.card_id));

  // The Brady Hierarchy owns its tiers on the page (not the global tiers table).
  const tiers = BRADY_TIERS.map((t) => ({
    id: t.id,
    name: t.name,
    card_count: cards.filter((c) => c.tier_id === t.id).length,
  }));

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

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={collectionJsonLd({ name: "The Brady Hierarchy", description: metadata.description as string, path: "/brady-hierarchy", items: explorerCards.map((c) => ({ name: c.name, slug: c.slug })) })} />
      <div className="flex items-center gap-3">
        <Coqui pose="idle" size={44} aria-label="" />
        <div>
          <h1 className="font-display text-lg uppercase tracking-tight">The Brady Hierarchy</h1>
          <p className="mt-1 text-sm text-muted">
            <span className="font-data text-base text-foreground">{cards.length}</span> definitive Tom Brady cards across{" "}
            <span className="font-data text-base text-foreground">{tiers.length}</span> tiers.
            {user ? " Search, filter, and sort your collection." : " Sign in to track what you own."}
          </p>
        </div>
      </div>

      <div className="mt-6">
        <HierarchyExplorer
          cards={explorerCards}
          tiers={tiers}
          signedIn={!!user}
          storageKey="brady.hierarchy.view"
          placeholderArt={legendArtForCatalog("brady-hierarchy")}
        />
      </div>
    </div>
  );
}
