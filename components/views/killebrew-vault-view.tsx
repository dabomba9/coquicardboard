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
  title: "Killebrew Vault — Harmon Killebrew's playing-era cards",
  description: "Browse Harmon Killebrew's playing-era card catalog (1955–1976) — search, filter, follow market value, and track what you own.",
  alternates: { canonical: "/killebrew-vault" },
  openGraph: {
    title: "Killebrew Vault — Harmon Killebrew's playing-era cards · Coqui Cardboard",
    description: "Browse Harmon Killebrew's playing-era card catalog (1955–1976) — search, filter, follow market value, and track what you own.",
    url: "/killebrew-vault",
    type: "website",
  },
};


// Self-canonical for plain pagination, hub canonical for filtered views — see vaultCanonical.
export function metadataFor(sp: SearchParamsRecord): Metadata {
  return { ...META, alternates: { canonical: vaultCanonical("/killebrew-vault", sp) } };
}

export async function KillebrewVaultView({ sp, user }: { sp: SearchParamsRecord; user: ViewUser }) {
  const params = parseVaultParams(sp);

  const [catalog, holdings, wantIds] = await Promise.all([
    getVaultCatalog("killebrew-vault"),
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
      <JsonLd data={collectionJsonLd({ name: "Killebrew Vault", description: META.description as string, path: "/killebrew-vault", items: tiles.map((t) => ({ name: t.name ?? "", slug: t.slug })) })} />
      <h1 className="font-display text-lg uppercase tracking-tight">Killebrew Vault</h1>
      <p className="mt-1 text-sm text-muted">
        <span className="font-data text-base text-foreground">{catalog.length.toLocaleString()}</span> Harmon Killebrew
        playing-era cards (1955–1976) · <span className="font-data text-base text-foreground">{withImage.toLocaleString()}</span> with images.
        {user ? " Track what you own and hunt down the rest." : " Sign in to track what you own."}
      </p>
      <VaultExplorer
        basePath="/killebrew-vault"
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
        placeholderArt={legendArtForCatalog("killebrew-vault")}
        player={playerForCatalog("killebrew-vault")}
      />
    </div>
  );
}
