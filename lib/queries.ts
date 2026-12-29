import { unstable_cache } from "next/cache";
import { vaultSetName } from "@/lib/card-about";
import { groupVaultSets, type VaultSet } from "@/lib/vault-sets";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchVaultRows, readVaultSnapshot } from "@/lib/vault-snapshot";
import { dedupeByImage } from "@/lib/dedupe-images";
import type {
  CardWithSet, Holding, Tier, CardPrice, Profile, PublicCollection,
  HierarchyCard,} from "@/lib/types";
import { historyCoverage, valuePortfolioSeries, type PriceHistoryRow } from "@/lib/portfolio";

// ---- Cached catalog reads (global, non-user) ----
// These read world-readable catalog/price rows with the cookieless admin client
// (unstable_cache callbacks cannot call cookies()) and cache the result so Supabase
// isn't re-queried on every request. Per-user reads stay dynamic (see further down).
// Caches are invalidated by time (revalidate) and by the nightly cron via
// revalidateTag("catalog" | "prices" | "vault-catalog").

export const getTiersCached = unstable_cache(
  async (): Promise<Tier[]> => {
    const { data, error } = await createAdminClient().from("tiers").select("*").order("rank");
    if (error) throw error;
    return data as Tier[];
  },
  ["tiers"],
  { revalidate: 86400, tags: ["catalog"] }
);

// Hierarchy catalog (cards + their set), parameterized by catalog so the MJ and Kobe
// hierarchies share one definition. The `catalog` is part of the unstable_cache key —
// without it the second catalog would serve the first's cached payload.
// Exactly the columns the hierarchy grids read — see HierarchyCard. Selecting
// "*, sets(*)" here cost 345 KB a fetch against 160 KB for these.
const HIERARCHY_COLUMNS =
  "id, slug, name, tier_id, card_number, year, image_url, rarity_rank, is_rookie, is_insert, is_parallel, serial_numbered, sets(name, slug)";

export function getHierarchyCatalog(catalog = "mj-hierarchy"): Promise<HierarchyCard[]> {
  return unstable_cache(
    async (): Promise<HierarchyCard[]> => {
      const { data, error } = await createAdminClient()
        .from("cards")
        .select(HIERARCHY_COLUMNS)
        .eq("catalog", catalog)
        .order("tier_id")
        .order("rarity_rank");
      if (error) throw error;
      return (data as unknown as HierarchyCard[]) ?? [];
    },
    ["hierarchy-catalog", catalog],
    { revalidate: 3600, tags: ["catalog", `catalog:${catalog}`] }
  )();
}

export function getCatalogValueMapCached(catalog = "mj-hierarchy"): Promise<[string, number][]> {
  return unstable_cache(
    async (): Promise<[string, number][]> => {
      // Returned as entries (Map isn't serializable in the cache). Caller rebuilds the Map.
      const db = createAdminClient();
      const map = new Map<string, number>();
      const { data: cards } = await db.from("cards").select("id, catalog_value_cents").eq("catalog", catalog);
      for (const c of (cards as { id: string; catalog_value_cents: number | null }[]) ?? []) {
        if (c.catalog_value_cents != null) map.set(c.id, c.catalog_value_cents);
      }
      const { data: prices } = await db.from("card_prices").select("card_id, median_cents").eq("grade_key", "raw").like("source", "ebay%");
      for (const p of (prices as { card_id: string; median_cents: number | null }[]) ?? []) {
        if (p.median_cents != null) map.set(p.card_id, p.median_cents);
      }
      return [...map.entries()];
    },
    ["catalog-value-map", catalog],
    { revalidate: 3600, tags: ["catalog", "prices", `catalog:${catalog}`] }
  )();
}

// Full Jordan Vault catalog (slim fields). The vault page filters/sorts/paginates
// this in-memory server-side (lib/vault-filter.ts) — the browser only ever receives
// one 48-card page.
//
// NOT wrapped in unstable_cache: the ~12k rows (with the `attributes` blob) are
// ~6.5MB, far over unstable_cache's 2MB entry limit, which made the cache write
// reject and surface as an unhandledRejection on /vault. Instead we memoize in
// process with a TTL — no 2MB cap, and warm server instances skip the re-query.
// Per-instance on serverless; the catalog only changes on re-seed/reconcile, so
// brief staleness is fine.
const vaultCatalogCache = new Map<string, { at: number; rows: VaultRow[] }>();
const VAULT_CATALOG_TTL_MS = 60 * 60 * 1000; // 1h

async function readVaultCatalogFromDb(catalog: string): Promise<VaultRow[]> {
  return (await fetchVaultRows(createAdminClient(), catalog)) as VaultRow[];
}

/**
 * Prefer the CDN copy (app/api/catalog/[catalog]) over reading 12k rows again.
 *
 * The request goes out to the edge, where the HTTP cache answers it; a miss costs
 * one trip through our own route, which then does the paged read once for every
 * instance rather than once per instance. `next.revalidate` rather than
 * `cache: "no-store"` because a no-store fetch makes the CDN-cached public pages
 * (app/anon) fail with "static to dynamic at runtime". The body is over the Data
 * Cache's 2MB item limit, so Next skips storing it — the HTTP cache does the work.
 */
async function readVaultCatalogFromCdn(catalog: string): Promise<VaultRow[] | null> {
  const site = process.env.NEXT_PUBLIC_SITE_URL;
  if (!site) return null;
  try {
    const res = await fetch(`${site.replace(/\/$/, "")}/api/catalog/${catalog}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const rows = (await res.json()) as VaultRow[];
    // A truncated or empty body must not be cached as the catalog.
    return Array.isArray(rows) && rows.length > 0 ? rows : null;
  } catch {
    return null;
  }
}

export async function getVaultCatalog(catalog = "mj-vault"): Promise<VaultRow[]> {
  const cached = vaultCatalogCache.get(catalog);
  if (cached && Date.now() - cached.at < VAULT_CATALOG_TTL_MS) return cached.rows;
  // Falling back to the database keeps /vault working if the route or the CDN
  // is unreachable; it is the old behaviour, just no longer the first choice.
  // R2 snapshot (free egress) first, then the CDN route, then the database.
  const out =
    ((await readVaultSnapshot(catalog)) as VaultRow[] | null) ??
    (await readVaultCatalogFromCdn(catalog)) ??
    (await readVaultCatalogFromDb(catalog));
  vaultCatalogCache.set(catalog, { at: Date.now(), rows: out });
  return out;
}

// Slim slug list for the sitemap (id+slug only). The full getVaultCatalog (~6.5MB
// with attributes) exceeds unstable_cache's 2MB ceiling, so the sitemap uses this
// lightweight cacheable list instead.
export type IndexableCard = { slug: string; lastModified: string };

// Cards worth submitting to search engines: those with an image OR a real eBay
// price. The rest render only a name/year/number over a placeholder, and there are
// ~19k of them — submitting that many near-duplicate thin pages burns crawl budget
// and drags on the ~6k pages that are actually worth ranking. They stay crawlable
// (and carry noindex,follow — see app/cards/[slug] generateMetadata); they just
// aren't advertised.
//
// Catalog-agnostic on purpose: the sitemap used to hand-list every catalog, so a
// new one was silently missing until someone remembered to add it.
export function getIndexableCardSlugs(): Promise<IndexableCard[]> {
  return unstable_cache(
    async (): Promise<IndexableCard[]> => {
      const db = createAdminClient();
      const bySlug = new Map<string, string>();

      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("cards")
          .select("slug, updated_at")
          .not("image_url", "is", null)
          .order("slug")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        const rows = (data as { slug: string; updated_at: string }[]) ?? [];
        for (const r of rows) bySlug.set(r.slug, r.updated_at);
        if (rows.length < PAGE) break;
      }

      // Priced-but-imageless cards still have something to say, so include them.
      const { data: priced, error: pErr } = await db
        .from("card_prices")
        .select("card_id")
        .not("median_cents", "is", null)
        .like("source", "ebay%");
      if (pErr) throw pErr;
      const ids = [...new Set((priced as { card_id: string }[] ?? []).map((r) => r.card_id))];
      for (let i = 0; i < ids.length; i += 200) {
        const { data, error } = await db
          .from("cards")
          .select("slug, updated_at")
          .in("id", ids.slice(i, i + 200));
        if (error) throw error;
        for (const r of (data as { slug: string; updated_at: string }[]) ?? []) bySlug.set(r.slug, r.updated_at);
      }

      return [...bySlug.entries()].map(([slug, lastModified]) => ({ slug, lastModified }));
    },
    ["indexable-card-slugs"],
    { revalidate: 86400, tags: ["catalog", "prices", "vault-catalog"] }
  )();
}

// Row counts for a catalog, for the OG share cards. Deliberately two `head: true`
// counts rather than reusing getVaultCatalog — that pulls ~6.5MB of rows into
// memory, which would be absurd work for a social image.
export function getCatalogCounts(catalog: string): Promise<{ total: number; withImage: number }> {
  return unstable_cache(
    async (): Promise<{ total: number; withImage: number }> => {
      const db = createAdminClient();
      const [{ count: total }, { count: withImage }] = await Promise.all([
        db.from("cards").select("*", { count: "exact", head: true }).eq("catalog", catalog),
        db.from("cards").select("*", { count: "exact", head: true }).eq("catalog", catalog).not("image_url", "is", null),
      ]);
      return { total: total ?? 0, withImage: withImage ?? 0 };
    },
    ["catalog-counts", catalog],
    { revalidate: 86400, tags: ["catalog", `catalog:${catalog}`] }
  )();
}

export function getVaultSlugs(catalog = "mj-vault"): Promise<string[]> {
  return unstable_cache(
    async (): Promise<string[]> => {
      const db = createAdminClient();
      const out: string[] = [];
      const PAGE = 1000;
      for (let from = 0; ; from += PAGE) {
        const { data, error } = await db
          .from("cards")
          .select("slug")
          .eq("catalog", catalog)
          .order("rarity_rank")
          .range(from, from + PAGE - 1);
        if (error) throw error;
        const rows = (data as { slug: string }[]) ?? [];
        out.push(...rows.map((r) => r.slug));
        if (rows.length < PAGE) break;
      }
      return out;
    },
    ["vault-slugs", catalog],
    { revalidate: 86400, tags: ["vault-catalog"] }
  )();
}

export const getCardBySlugCached = unstable_cache(
  async (slug: string): Promise<CardWithSet | null> => {
    const { data } = await createAdminClient().from("cards").select("*, sets(*)").eq("slug", slug).maybeSingle();
    return (data as CardWithSet) ?? null;
  },
  ["card-by-slug"],
  { revalidate: 3600, tags: ["catalog"] }
);

// One round trip for everything the card page needs about prices: the real
// marketplace (eBay) rows, plus the source='none' sentinel row the pricing scripts
// write when eBay was checked and nothing matched (lets an unpriced card page say
// "checked, nothing listed" instead of implying no one has looked; null if never
// checked). Prices only change in the nightly refresh, which revalidates the
// "prices" tag, so a long TTL is safe.
export const getCardPriceDataCached = unstable_cache(
  async (cardId: string): Promise<{ prices: CardPrice[]; lastChecked: string | null }> => {
    const { data } = await createAdminClient()
      .from("card_prices")
      .select("*")
      .eq("card_id", cardId)
      .or("source.like.ebay*,source.eq.none");
    const rows = (data as CardPrice[]) ?? [];
    const prices = rows.filter((r) => r.source.startsWith("ebay")); // real marketplace prices only
    const checks = rows.filter((r) => r.source === "none").map((r) => r.as_of).sort();
    return { prices, lastChecked: checks[checks.length - 1] ?? null };
  },
  ["card-price-data"],
  { revalidate: 21600, tags: ["prices"] }
);

export async function getCardPricesCached(cardId: string): Promise<CardPrice[]> {
  return (await getCardPriceDataCached(cardId)).prices;
}

export async function getPriceCheckCached(cardId: string): Promise<string | null> {
  return (await getCardPriceDataCached(cardId)).lastChecked;
}

export const getPriceHistoryCached = unstable_cache(
  async (cardId: string): Promise<PriceSeries[]> => {
    const { data } = await createAdminClient()
      .from("price_history")
      .select("grade_key, value_cents, recorded_on")
      .eq("card_id", cardId)
      .like("source", "ebay%")
      .order("recorded_on");
    const map = new Map<string, { date: string; value: number }[]>();
    for (const r of (data as { grade_key: string; value_cents: number; recorded_on: string }[]) ?? []) {
      if (!map.has(r.grade_key)) map.set(r.grade_key, []);
      map.get(r.grade_key)!.push({ date: r.recorded_on, value: r.value_cents });
    }
    const order = (g: string) => (g === "raw" ? 0 : g.startsWith("PSA10") ? 1 : g.startsWith("BGS") ? 2 : 3);
    return [...map.entries()]
      .map(([grade_key, points]) => ({ grade_key, points }))
      .sort((a, b) => order(a.grade_key) - order(b.grade_key));
  },
  ["price-history"],
  { revalidate: 21600, tags: ["prices"] }
);

export const getRelatedCardsCached = unstable_cache(
  async (setId: string, excludeId: string, limit = 12): Promise<CardWithSet[]> => {
    const { data } = await createAdminClient()
      .from("cards")
      .select("*, sets(*)")
      .eq("set_id", setId)
      .neq("id", excludeId)
      .order("rarity_rank")
      .limit(limit);
    return (data as CardWithSet[]) ?? [];
  },
  ["related-cards"],
  { revalidate: 3600, tags: ["catalog"] }
);

// Every card in one vault set (same catalog, same name prefix), cached per set.
// The arguments are part of the cache key — the old related-cards cache keyed on
// catalog alone, so every Jordan Vault page showed the same twelve "related" cards.
const getVaultSetCards = unstable_cache(
  async (catalog: string, setName: string): Promise<CardWithSet[]> => {
    const pattern = setName.replace(/[\\%_]/g, (ch) => `\\${ch}`) + " #%";
    const { data } = await createAdminClient()
      .from("cards")
      .select("*, sets(*)")
      .eq("catalog", catalog)
      .ilike("name", pattern)
      .order("rarity_rank")
      .limit(300);
    return (data as CardWithSet[]) ?? [];
  },
  ["vault-set-cards"],
  { revalidate: 3600, tags: ["catalog"] }
);

// Same manufacturer, nearest years first — the fallback when a set has too few
// other cards to fill the strip. Keyed by its arguments (see above).
const getVaultManufacturerCards = unstable_cache(
  async (catalog: string, manufacturer: string): Promise<CardWithSet[]> => {
    const { data } = await createAdminClient()
      .from("cards")
      .select("*, sets(*)")
      .eq("catalog", catalog)
      .eq("attributes->>manufacturer", manufacturer)
      .order("rarity_rank")
      .limit(400);
    return (data as CardWithSet[]) ?? [];
  },
  ["vault-manufacturer-cards"],
  { revalidate: 3600, tags: ["catalog"] }
);

// Other cards printed the same year in a vault, pictured ones first — the card page's
// second "More from <year>" strip. Keyed by (catalog, year): one small query per
// year per 6h, shared by every card page of that year.
export const getSameYearVaultCards = unstable_cache(
  async (catalog: string, year: number): Promise<CardWithSet[]> => {
    const { data } = await createAdminClient()
      .from("cards")
      .select("*, sets(*)")
      .eq("catalog", catalog)
      .eq("year", year)
      .order("rarity_rank")
      .limit(120);
    const rows = (data as CardWithSet[]) ?? [];
    // Pictured cards first (stable within each group), so the strip isn't all placeholders.
    return [...rows.filter((c) => c.image_url), ...rows.filter((c) => !c.image_url)];
  },
  ["vault-same-year-cards"],
  { revalidate: 21600, tags: ["catalog"] }
);

/**
 * Related cards for a vault card page: others from the same set first, then the
 * same manufacturer's nearest years. Also returns how many cards the vault holds
 * in this card's set (for the "About this card" text).
 */
export async function getRelatedVaultCards(
  card: { id: string; name: string; year: number | null; catalog: string; manufacturer: string | null; imageUrl?: string | null },
  limit = 12
): Promise<{ related: CardWithSet[]; setName: string | null; setCount: number }> {
  const setName = vaultSetName(card.name);
  const setCards = setName ? await getVaultSetCards(card.catalog, setName) : [];
  // Variants often share one scan; show each picture once (and not the page's own picture).
  const related = dedupeByImage(setCards.filter((c) => c.id !== card.id), [card.imageUrl]).slice(0, limit);
  if (related.length < limit && card.manufacturer) {
    const seen = new Set([card.id, ...related.map((c) => c.id)]);
    const more = (await getVaultManufacturerCards(card.catalog, card.manufacturer)).filter((c) => !seen.has(c.id));
    if (card.year != null) more.sort((a, b) => Math.abs((a.year ?? 9999) - card.year!) - Math.abs((b.year ?? 9999) - card.year!));
    related.push(...dedupeByImage(more, [card.imageUrl, ...related.map((c) => c.image_url)]).slice(0, limit - related.length));
  }
  return { related, setName, setCount: setCards.length };
}

// ---- Catalog (public, read-only) ----

// UNCACHED, and reads through the request-bound client. Fine for the admin and
// collection pages, which are behind auth and barely trafficked. Keep it off
// public routes: the home page used this and getAllCards and re-read both on
// every visit — together the top two GETs in production after the price writer.
export async function getTiers(): Promise<Tier[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tiers").select("*").order("rank");
  if (error) throw error;
  return data as Tier[];
}

export async function getCardsByTier(): Promise<Record<number, CardWithSet[]>> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cards")
    .select("*, sets(*)")
    .eq("catalog", "mj-hierarchy") // the 378-card hierarchy only; vault cards live under catalog='mj-vault'
    .order("tier_id")
    .order("rarity_rank");
  if (error) throw error;
  const grouped: Record<number, CardWithSet[]> = {};
  for (const c of (data as CardWithSet[]) ?? []) {
    (grouped[c.tier_id] ??= []).push(c);
  }
  return grouped;
}

export async function getAllCards(): Promise<CardWithSet[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cards")
    .select("*, sets(*)")
    .eq("catalog", "mj-hierarchy") // hierarchy only
    .order("tier_id")
    .order("rarity_rank");
  if (error) throw error;
  return (data as CardWithSet[]) ?? [];
}


export type PriceSeries = { grade_key: string; points: { date: string; value: number }[] };

export async function getPriceHistory(cardId: string): Promise<PriceSeries[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("price_history")
    .select("grade_key, value_cents, recorded_on")
    .eq("card_id", cardId)
    .like("source", "ebay%")
    .order("recorded_on");
  const map = new Map<string, { date: string; value: number }[]>();
  for (const r of (data as { grade_key: string; value_cents: number; recorded_on: string }[]) ?? []) {
    if (!map.has(r.grade_key)) map.set(r.grade_key, []);
    map.get(r.grade_key)!.push({ date: r.recorded_on, value: r.value_cents });
  }
  // raw first, then graded high→low
  const order = (g: string) => (g === "raw" ? 0 : g.startsWith("PSA10") ? 1 : g.startsWith("BGS") ? 2 : 3);
  return [...map.entries()]
    .map(([grade_key, points]) => ({ grade_key, points }))
    .sort((a, b) => order(a.grade_key) - order(b.grade_key));
}

// Portfolio value over time: value the user's CURRENT holdings at each historical date.
// Thin DB wrapper around the pure `valuePortfolioSeries` (lib/portfolio.ts). Also reports how
// many of the owned cards have any price history, since the chart can only cover those.
export async function getPortfolioSeries(holdings: Holding[]): Promise<{ series: { date: string; value: number }[]; covered: number; total: number }> {
  const cardIds = [...new Set(holdings.map((h) => h.card_id))];
  if (cardIds.length === 0) return { series: [], covered: 0, total: 0 };
  const supabase = await createClient();
  const { data } = await supabase
    .from("price_history")
    .select("card_id, grade_key, value_cents, recorded_on")
    .in("card_id", cardIds)
    .like("source", "ebay%");
  const rows = (data as PriceHistoryRow[]) ?? [];
  return { series: valuePortfolioSeries(holdings, rows), ...historyCoverage(cardIds, rows) };
}

// Distinct number of collectors who own this card. Uses the server-only
// service-role client to read across users (RLS-bypassing), returning ONLY an
// aggregate count — no identities. Safe for a public page.
export const getCardOwnerCount = unstable_cache(
  async (cardId: string): Promise<number> => {
    const { createAdminClient } = await import("@/lib/supabase/admin");
    const admin = createAdminClient();
    const { data } = await admin.from("holdings").select("user_id").eq("card_id", cardId);
    return new Set(((data as { user_id: string }[]) ?? []).map((r) => r.user_id)).size;
  },
  ["card-owner-count"],
  // Cached: it ran on every render. A count that lags a few hours is fine.
  { revalidate: 21600, tags: ["holdings"] }
);

export async function getRelatedCards(setId: string, excludeId: string, limit = 12): Promise<CardWithSet[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("cards")
    .select("*, sets(*)")
    .eq("set_id", setId)
    .neq("id", excludeId)
    .order("rarity_rank")
    .limit(limit);
  return (data as CardWithSet[]) ?? [];
}

// All Jordan Vault cards (catalog='mj-vault'). PostgREST caps a select at 1000
// rows, so page through the ~12k in chunks. Returns the slim fields the explorer
// needs (vault metadata lives in `attributes`).
export type VaultRow = {
  id: string;
  slug: string;
  name: string | null;
  card_number: string | null;
  year: number | null;
  image_url: string | null;
  attributes: Record<string, unknown>;
  // Only selected by getOwnedVaultCards, which spans all four vault catalogs.
  catalog?: string;
};
export async function getVaultCards(): Promise<VaultRow[]> {
  const supabase = await createClient();
  const out: VaultRow[] = [];
  const PAGE = 1000;
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("cards")
      .select("id, slug, name, card_number, year, image_url, attributes")
      .eq("catalog", "mj-vault")
      .order("rarity_rank")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = (data as VaultRow[]) ?? [];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

// Owned cards from every catalog EXCEPT the MJ hierarchy, which is the only one
// /collection's tier grid can render (that grid is built from the shared 4-tier
// table, and other catalogs' tier_id means something different or is null).
// Without this they were invisible on the page: it used to ask for mj-vault only,
// so owned Kobe, Mamba, Clemente and Killebrew cards appeared nowhere at all.
// Returns `catalog` so the caller can group them under the right heading.
export async function getOwnedNonHierarchyCards(cardIds: string[]): Promise<VaultRow[]> {
  if (cardIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("cards")
    .select("id, slug, name, card_number, year, image_url, attributes, catalog")
    .neq("catalog", "mj-hierarchy")
    .in("id", cardIds)
    .order("name");
  return (data as VaultRow[]) ?? [];
}

export async function getCardBySlug(slug: string): Promise<CardWithSet | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("cards").select("*, sets(*)").eq("slug", slug).maybeSingle();
  return (data as CardWithSet) ?? null;
}

export async function getCardPrices(cardId: string): Promise<CardPrice[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("card_prices")
    .select("*")
    .eq("card_id", cardId)
    .like("source", "ebay%"); // real marketplace prices only
  return (data as CardPrice[]) ?? [];
}

// ---- Per-user (RLS-scoped to the signed-in user) ----

export async function getMyHoldings(): Promise<Holding[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("holdings").select("*").order("created_at");
  return (data as Holding[]) ?? [];
}

export async function getMyHoldingsForCard(cardId: string): Promise<Holding[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("holdings")
    .select("*")
    .eq("card_id", cardId)
    .order("created_at");
  return (data as Holding[]) ?? [];
}

import { computeTierSummary, type CardIndexRow } from "@/lib/summary";
export { computeTierSummary, type CardIndexRow };

// Lightweight card index (378 rows) for mapping holdings -> tier and base value.
export async function getCardIndex(): Promise<CardIndexRow[]> {
  const supabase = await createClient();
  const { data } = await supabase.from("cards").select("id, tier_id, catalog_value_cents").eq("catalog", "mj-hierarchy");
  return (data as CardIndexRow[]) ?? [];
}

// Best price per (card_id, grade_key) for the given cards, keyed "cardId|gradeKey".
export async function getPriceMap(cardIds: string[]): Promise<Map<string, number>> {
  const map = new Map<string, number>();
  if (cardIds.length === 0) return map;
  const supabase = await createClient();
  const { data } = await supabase
    .from("card_prices")
    .select("card_id, grade_key, median_cents")
    .in("card_id", cardIds)
    .like("source", "ebay%"); // real marketplace prices only
  for (const row of (data as { card_id: string; grade_key: string; median_cents: number | null }[]) ?? []) {
    if (row.median_cents != null) map.set(`${row.card_id}|${row.grade_key}`, row.median_cents);
  }
  return map;
}

// ---- Analytics ----

import type { OwnedCardMeta, PriceHistoryRow as AnalyticsHistoryRow } from "@/lib/analytics";

export async function getOwnedCardMeta(cardIds: string[]): Promise<Map<string, OwnedCardMeta>> {
  const map = new Map<string, OwnedCardMeta>();
  if (cardIds.length === 0) return map;
  const supabase = await createClient();
  const { data } = await supabase
    .from("cards")
    .select("id, name, slug, tier_id, print_run, serial_numbered, catalog_value_cents, sets(name)")
    .in("id", cardIds);
  type Row = OwnedCardMeta & { sets: { name: string }[] | { name: string } | null };
  for (const r of (data as unknown as Row[]) ?? []) {
    const set = Array.isArray(r.sets) ? r.sets[0]?.name : r.sets?.name;
    map.set(r.id, {
      id: r.id, name: r.name, slug: r.slug, tier_id: r.tier_id,
      print_run: r.print_run, serial_numbered: r.serial_numbered,
      catalog_value_cents: r.catalog_value_cents, set_name: set ?? null,
    });
  }
  return map;
}

export async function getPriceHistoryForCards(cardIds: string[]): Promise<AnalyticsHistoryRow[]> {
  if (cardIds.length === 0) return [];
  const supabase = await createClient();
  const { data } = await supabase
    .from("price_history")
    .select("card_id, grade_key, value_cents, recorded_on")
    .in("card_id", cardIds)
    .like("source", "ebay%");
  return (data as AnalyticsHistoryRow[]) ?? [];
}

// Wanted cards whose current raw price is at/below the user's max target.
export async function getWatchlistDeals(): Promise<
  { name: string; slug: string; target: number; current: number }[]
> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("want_list")
    .select("card_id, max_price_cents, cards(name, slug)")
    .not("max_price_cents", "is", null);
  type Row = { card_id: string; max_price_cents: number; cards: { name: string; slug: string }[] | { name: string; slug: string } | null };
  const rows = (data as unknown as Row[]) ?? [];
  const priceMap = await getPriceMap(rows.map((r) => r.card_id));
  const out: { name: string; slug: string; target: number; current: number }[] = [];
  for (const r of rows) {
    const card = Array.isArray(r.cards) ? r.cards[0] : r.cards;
    const current = priceMap.get(`${r.card_id}|raw`);
    if (card && current != null && current <= r.max_price_cents) {
      out.push({ name: card.name, slug: card.slug, target: r.max_price_cents, current });
    }
  }
  return out.sort((a, b) => a.current - b.current);
}

// ---- Want list & profile ----

export type WantListItem = CardWithSet & {
  want_id: string;
  priority: number;
  target_cents: number | null;
  current_cents: number | null;
};
export async function getMyWantList(): Promise<WantListItem[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("want_list")
    .select("id, priority, max_price_cents, cards(*, sets(*))")
    .order("priority");
  type Row = { id: string; priority: number; max_price_cents: number | null; cards: CardWithSet };
  const rows = (data as unknown as Row[]) ?? [];
  // Current value: raw eBay median where we have it, else the seeded catalog value.
  const priceMap = await getPriceMap(rows.map((r) => r.cards.id));
  return rows.map((r) => ({
    ...r.cards,
    want_id: r.id,
    priority: r.priority,
    target_cents: r.max_price_cents,
    current_cents: priceMap.get(`${r.cards.id}|raw`) ?? r.cards.catalog_value_cents ?? null,
  }));
}

export async function getMyWantCardIds(): Promise<Set<string>> {
  const supabase = await createClient();
  const { data } = await supabase.from("want_list").select("card_id");
  return new Set(((data as { card_id: string }[]) ?? []).map((r) => r.card_id));
}

export async function getMyProfile(): Promise<Profile | null> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;
  const { data } = await supabase.from("profiles").select("*").eq("id", user.id).maybeSingle();
  return (data as Profile) ?? null;
}

export async function getPublicCollection(username: string): Promise<PublicCollection | null> {
  const supabase = await createClient();
  const { data } = await supabase.rpc("get_public_collection", { p_username: username });
  return (data as PublicCollection) ?? null;
}

// ---- Vault set (checklist) pages ----

/** A vault catalog's cards grouped into sets (see lib/vault-sets.ts). Rides on the
 *  in-memory getVaultCatalog cache; grouping ~12k rows is cheap. */
export async function getVaultSets(catalog: string): Promise<VaultSet<VaultRow>[]> {
  return groupVaultSets(await getVaultCatalog(catalog));
}

/** Real (eBay) raw medians for a set of cards, keyed by card id. */
export async function getRawPrices(cardIds: string[]): Promise<Map<string, number>> {
  const out = new Map<string, number>();
  const db = createAdminClient();
  for (let i = 0; i < cardIds.length; i += 200) {
    const { data } = await db
      .from("card_prices")
      .select("card_id, median_cents")
      .in("card_id", cardIds.slice(i, i + 200))
      .eq("grade_key", "raw")
      .like("source", "ebay%")
      .not("median_cents", "is", null);
    for (const r of (data as { card_id: string; median_cents: number }[]) ?? []) out.set(r.card_id, r.median_cents);
  }
  return out;
}

// ---- Home page ----

const VAULT_SLUGS = ["mj-vault", "kobe-vault", "clemente-vault", "killebrew-vault"];

/** The vault cards most recently given an image (newest updated first). */
export const getRecentlyPictured = unstable_cache(
  async (limit = 12): Promise<CardWithSet[]> => {
    const { data } = await createAdminClient()
      .from("cards")
      .select("*, sets(*)")
      .in("catalog", VAULT_SLUGS)
      .not("image_url", "is", null)
      .order("updated_at", { ascending: false })
      .limit(limit);
    return (data as CardWithSet[]) ?? [];
  },
  ["recently-pictured"],
  { revalidate: 3600, tags: ["catalog"] }
);

/** Live site-wide counts for the home stats band. */
export const getSiteCounts = unstable_cache(
  async (): Promise<{ cards: number; pictured: number; priced: number }> => {
    const db = createAdminClient();
    const [all, pic] = await Promise.all([
      db.from("cards").select("id", { count: "exact", head: true }),
      db.from("cards").select("id", { count: "exact", head: true }).not("image_url", "is", null),
    ]);
    const priced = new Set<string>();
    for (let from = 0; ; from += 1000) {
      const { data } = await db.from("card_prices").select("card_id").like("source", "ebay%").not("median_cents", "is", null).range(from, from + 999);
      for (const r of (data as { card_id: string }[]) ?? []) priced.add(r.card_id);
      if (!data || data.length < 1000) break;
    }
    return { cards: all.count ?? 0, pictured: pic.count ?? 0, priced: priced.size };
  },
  ["site-counts"],
  { revalidate: 3600, tags: ["catalog", "prices"] }
);
