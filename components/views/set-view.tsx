import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getVaultSets, getRawPrices } from "@/lib/queries";
import { catalogMeta } from "@/lib/catalogs";
import { playerForCatalog } from "@/lib/image-search";
import { legendArtForCatalog } from "@/lib/legends";
import { formatCardNumber } from "@/lib/card-about";
import { isSetPageWorthy } from "@/lib/vault-sets";
import { CardThumb } from "@/components/card-thumb";
import { formatUsd } from "@/lib/utils";
import type { ViewUser } from "@/lib/view-user";
import { getMyHoldings } from "@/lib/queries";
import { SetProgressPanel } from "@/components/set-progress-panel";

// Checklist pages for vault sets: every card the vault holds from one set, with
// images and observed eBay prices. Signed-in visitors also see their progress through the
// set. Rendered by the live page (user from cookies) and the CDN-cached anonymous copy (null).

export type SetParams = Promise<{ catalog: string; set: string }>;
type Params = SetParams;

async function load(params: Params) {
  const { catalog, set } = await params;
  const meta = catalogMeta(catalog);
  if (!meta || meta.kind !== "vault" || meta.unlisted) return null;
  const found = (await getVaultSets(catalog)).find((s) => s.slug === set);
  if (!found) return null;
  const prices = await getRawPrices(found.cards.map((c) => c.id));
  return { catalog, meta, set: found, prices, player: playerForCatalog(catalog) };
}

const yearSpan = (a: number | null, b: number | null) => (a == null ? null : a === b ? String(a) : `${a}–${b}`);

export async function setMetadata(params: Params): Promise<Metadata> {
  const d = await load(params);
  if (!d) return {};
  const { set, meta, player, prices } = d;
  const url = `/sets/${d.catalog}/${set.slug}`;
  const title = `${set.name} — ${player} checklist`;
  const description = `All ${set.cards.length} ${player} cards from ${set.name} in the ${meta.label}: a checklist with card images and eBay prices.`;
  return {
    title,
    description,
    alternates: { canonical: url },
    // Same rule as card pages: nothing to show beyond a list of names → not indexed.
    ...(isSetPageWorthy(set, prices.size) ? {} : { robots: { index: false, follow: true } }),
    openGraph: { title: `${title} · Coqui Cardboard`, description, url, type: "website" },
  };
}

export async function SetView({ params, user }: { params: Params; user: ViewUser }) {
  const d = await load(params);
  if (!d) notFound();
  const { set, meta, player, prices, catalog } = d;
  const priced = set.cards.filter((c) => prices.has(c.id));
  const values = priced.map((c) => prices.get(c.id)!);
  const years = yearSpan(set.yearFrom, set.yearTo);
  const art = legendArtForCatalog(catalog);
  const ownedIds = user ? new Set((await getMyHoldings()).map((h) => h.card_id)) : new Set<string>();

  // A short summary from the checklist's own numbers.
  const summary = [
    `The ${meta.label} tracks ${set.cards.length} ${player} card${set.cards.length === 1 ? "" : "s"} from ${set.name}${years ? `, issued ${years}` : ""}.`,
    `${set.imaged} ${set.imaged === 1 ? "has" : "have"} a pictured scan.`,
    values.length
      ? `${values.length} currently ${values.length === 1 ? "has" : "have"} an eBay price, ranging from ${formatUsd(Math.min(...values))} to ${formatUsd(Math.max(...values))} raw.`
      : null,
  ].filter(Boolean).join(" ");

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">
      <Link href={meta.href} className="text-[11px] uppercase tracking-wide text-muted hover:text-foreground">← {meta.label}</Link>
      <h1 className="mt-4 font-display text-lg leading-relaxed tracking-tight">{set.name} checklist</h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-muted">{summary}</p>
      {user && <SetProgressPanel cards={set.cards.map((c) => ({ id: c.id, slug: c.slug, name: c.name ?? "", card_number: c.card_number }))} ownedIds={[...ownedIds]} prices={Object.fromEntries(prices)} />}

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6">
        {set.cards.map((c) => (
          <Link key={c.id} href={`/cards/${c.slug}`} className="group relative">
            {ownedIds.has(c.id) && (
              <span className="pixel-panel absolute right-1 top-1 z-10 px-1.5 py-0.5 font-data text-[11px] leading-none text-accent" title="You own this card">✓ OWNED</span>
            )}
            <CardThumb
              card={{ name: c.name ?? "", card_number: c.card_number, year: c.year, tier_id: 4, image_url: c.image_url, sets: { name: set.name } }}
              placeholderArt={art}
              className="transition-transform group-hover:-translate-y-1"
            />
            <div className="mt-1 text-xs leading-tight">
              <span className="font-data text-muted">{formatCardNumber(c.card_number)}</span>
              {prices.has(c.id) && <span className="ml-1.5 font-num">{formatUsd(prices.get(c.id)!)}</span>}
            </div>
            <div className="line-clamp-2 text-[11px] leading-tight text-muted group-hover:text-foreground">{c.name}</div>
          </Link>
        ))}
      </div>
    </div>
  );
}
