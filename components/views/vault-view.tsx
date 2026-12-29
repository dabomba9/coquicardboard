import type { Metadata } from "next";
import { getVaultCatalog, getMyHoldings, getMyWantCardIds } from "@/lib/queries";
import type { ViewUser } from "@/lib/view-user";
import { VaultExplorer, type VaultTile } from "@/components/vault-explorer";
import { varietyTrophies } from "@/lib/progress";
import { legendArtForCatalog } from "@/lib/legends";
import { playerForCatalog } from "@/lib/image-search";
import { JsonLd } from "@/components/json-ld";
import { collectionJsonLd } from "@/lib/structured-data";
import {
  parseVaultParams,
  vaultCanonical,
  vaultFilterOptions,
  vaultFacets,
  filterSortVault,
  type SearchParamsRecord,
} from "@/lib/vault-filter";

const META: Metadata = {
  title: "Jordan Vault — every Michael Jordan card",
  description: "Browse 12,000+ Michael Jordan cards — search, filter, follow market value, and track what you own.",
  alternates: { canonical: "/vault" },
  openGraph: {
    title: "Jordan Vault — every Michael Jordan card · Coqui Cardboard",
    description: "Browse 12,000+ Michael Jordan cards — search, filter, follow market value, and track what you own.",
    url: "/vault",
    type: "website",
  },
};


// Self-canonical for plain pagination, hub canonical for filtered views — see vaultCanonical.
export function metadataFor(sp: SearchParamsRecord): Metadata {
  return { ...META, alternates: { canonical: vaultCanonical("/vault", sp) } };
}

export async function VaultView({ sp, user }: { sp: SearchParamsRecord; user: ViewUser }) {
  const params = parseVaultParams(sp);

  const [catalog, holdings, wantIds] = await Promise.all([
    getVaultCatalog(),
    user ? getMyHoldings() : Promise.resolve([]),
    user ? getMyWantCardIds() : Promise.resolve(new Set<string>()),
  ]);

  const ownedIds = new Set(holdings.map((h) => h.card_id));
  const tradeIds = new Set(holdings.filter((h) => h.for_trade).map((h) => h.card_id));

  const options = vaultFilterOptions(catalog);
  const facets = vaultFacets(catalog, ownedIds);
  const { items, total, pages, page } = filterSortVault(catalog, params, ownedIds);

  const tiles: VaultTile[] = items.map((it) => ({
    ...it,
    owned: ownedIds.has(it.id),
    forTrade: tradeIds.has(it.id),
    wanted: wantIds.has(it.id),
  }));

  const withImage = catalog.reduce((n, c) => n + (c.image_url ? 1 : 0), 0);
  const ownedCount = facets[0]?.owned ?? 0;
  const variety = user ? varietyTrophies(catalog, ownedIds) : [];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <JsonLd data={collectionJsonLd({ name: "Jordan Vault", description: META.description as string, path: "/vault", items: tiles.map((t) => ({ name: t.name ?? "", slug: t.slug })) })} />
      <h1 className="font-display text-lg uppercase tracking-tight">Jordan Vault</h1>
      <p className="mt-1 text-sm text-muted">
        <span className="font-data text-base text-foreground">{catalog.length.toLocaleString()}</span> Michael Jordan
        cards · <span className="font-data text-base text-foreground">{withImage.toLocaleString()}</span> with images.
        {user ? " Track what you own and hunt down the rest." : " Sign in to track what you own."}
      </p>
      <VaultExplorer
        basePath="/vault"
        tiles={tiles}
        params={params}
        options={options}
        facets={facets}
        total={total}
        pages={pages}
        page={page}
        signedIn={!!user}
        ownedCount={ownedCount}
        variety={variety}
        placeholderArt={legendArtForCatalog("mj-vault")}
        player={playerForCatalog("mj-vault")}
      />
    </div>
  );
}
