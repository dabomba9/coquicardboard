import { NextResponse, type NextRequest } from "next/server";
import { revalidateTag } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { ebayConfigured, searchEbayListings, searchEbaySoldItems, EbayInsightsNoAccessError } from "@/lib/ebay";
import { buildQuery, playerForCatalog } from "@/lib/image-search";
import { priceFromListings } from "@/lib/ebay-match";
import { hasIndistinguishableSibling } from "@/lib/pricing-eligibility";
import { nextToPrice, PRICED_CATALOGS } from "@/lib/price-rotation";

export const maxDuration = 300;

/** Stop starting new cards after this, so the run ends cleanly inside maxDuration. */
const TIME_BUDGET_MS = 240_000;
const AT_ONCE = 4;
const grades = (tier: number) => [
  { key: "raw", suffix: "" },
  { key: "PSA10", suffix: "PSA 10" },
  { key: "PSA9", suffix: "PSA 9" },
  ...(tier <= 2 ? [{ key: "BGS9.5", suffix: "BGS 9.5" }] : []),
];

// Nightly: refresh eBay asking medians for a seventh of the hierarchy cards, the longest
// unchecked first, so each one is looked at weekly. Secured by CRON_SECRET (Vercel sends it as a Bearer token).
export async function GET(request: NextRequest) {
  if (process.env.CRON_SECRET) {
    if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  if (!ebayConfigured()) return NextResponse.json({ error: "ebay not configured" }, { status: 200 });

  const admin = createAdminClient();
  const today = new Date().toISOString().slice(0, 10);

  const started = Date.now();
  type CardRow = { id: string; name: string; tier_id: number | null; catalog: string; card_number: string | null; slug: string | null; card_prices: { as_of: string }[] | null };
  const all: CardRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await admin
      .from("cards")
      .select("id, name, tier_id, catalog, card_number, slug, card_prices(as_of)")
      .in("catalog", PRICED_CATALOGS)
      .order("id")
      .range(from, from + 999);
    if (error) return NextResponse.json({ error: "could not read cards" }, { status: 500 });
    all.push(...(data as CardRow[]));
    if (data.length < 1000) break;
  }
  const targets = nextToPrice(all).map((c) => ({ ...c, tier: c.tier_id ?? 4, isNew: !c.card_prices?.length }));

  let updated = 0, soldRows = 0;
  let soldAccessible = true; // flips off after the first no-access, to stop retrying
  let skippedAmbiguous = 0;
  let looked = 0;
  const updatedSlugs: string[] = [];
  // Records that a card was looked at without ever nulling a real price:
  //  • no rows yet → a raw row with a null median and source 'none' (nulls never display)
  //  • otherwise → bump as_of, keeping the medians, so it goes to the back of the queue.
  const markChecked = async (card: (typeof targets)[number]) => {
    const now = new Date().toISOString();
    if (card.isNew) {
      await admin.from("card_prices").insert(
        { card_id: card.id, grade_key: "raw", median_cents: null, last_sale_cents: null,
          currency: "USD", sample_size: 0, source: "none", as_of: now }
      );
    } else {
      await admin.from("card_prices").update({ as_of: now }).eq("card_id", card.id);
    }
  };

  const refresh = async (card: (typeof targets)[number]) => {
    looked++;
    // No price for a card the matcher cannot tell from a sibling — the listings
    // would be the group's, not this card's. See lib/pricing-eligibility.
    if (await hasIndistinguishableSibling(admin, card)) { skippedAmbiguous++; await markChecked(card); return; }
    const base = buildQuery(card.name, playerForCatalog(card.catalog));
    let wroteReal = false, failed = false;
    await Promise.all(grades(card.tier).map(async (g) => {
      const query = g.suffix ? `${base} ${g.suffix}` : base;
      try {
        // Prefer REAL sold comps (Marketplace Insights); fall back to asking listings.
        let median: number | null = null, count = 0, source = "ebay (asking)", histSource = "ebay";
        if (soldAccessible) {
          try {
            const sold = await searchEbaySoldItems(query);
            const r = priceFromListings(sold, card.name, g.key, 2);
            if (r) { median = r.medianCents; count = r.count; source = "ebay (sold)"; histSource = "ebay-sold"; }
          } catch (e) {
            if (e instanceof EbayInsightsNoAccessError) soldAccessible = false;
            else throw e;
          }
        }
        if (median === null) {
          const r = priceFromListings(await searchEbayListings(query), card.name, g.key, 3);
          if (!r) return;
          median = r.medianCents; count = r.count;
        }
        await admin.from("card_prices").upsert(
          { card_id: card.id, grade_key: g.key, median_cents: median, last_sale_cents: median,
            currency: "USD", sample_size: count, source, as_of: new Date().toISOString() },
          { onConflict: "card_id,grade_key" }
        );
        await admin.from("price_history").delete()
          .match({ card_id: card.id, grade_key: g.key, recorded_on: today, source: histSource });
        await admin.from("price_history").insert(
          { card_id: card.id, grade_key: g.key, value_cents: median, recorded_on: today, source: histSource }
        );
        updated++;
        wroteReal = true;
        if (source === "ebay (sold)") soldRows++;
      } catch { failed = true; /* skip grade on error */ }
    }));
    if (wroteReal && card.slug) updatedSlugs.push(card.slug);
    // If eBay failed, leave the card at the front of the queue for the next run.
    if (!wroteReal && !failed) await markChecked(card);
  };

  let next = 0;
  await Promise.all(Array.from({ length: AT_ONCE }, async () => {
    while (next < targets.length && Date.now() - started < TIME_BUDGET_MS) await refresh(targets[next++]);
  }));
  // Mark cached catalog/price reads stale (stale-while-revalidate) so fresh prices
  // surface without waiting out the revalidate window. "max" is the recommended profile.
  if (updated > 0) { revalidateTag("prices", "max"); revalidateTag("vault-catalog", "max"); }

  // Notify IndexNow (Bing, Yandex, etc.) about every card page whose price changed,
  // so search engines re-crawl updated structured data without waiting days. The key
  // file is already deployed at /bb67cfb31d24b1246f5dadb2f7e2c3d9.txt.
  let indexNowStatus: number | null = null;
  const host = new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://coquicardboard.com").host;
  if (updatedSlugs.length > 0 && !/^(localhost|127\.)/.test(host)) {
    const key = "bb67cfb31d24b1246f5dadb2f7e2c3d9";
    try {
      const res = await fetch("https://api.indexnow.org/indexnow", {
        method: "POST",
        headers: { "Content-Type": "application/json; charset=utf-8" },
        body: JSON.stringify({
          host,
          key,
          keyLocation: `https://${host}/${key}.txt`,
          urlList: updatedSlugs.map((s) => `https://${host}/cards/${s}`),
        }),
      });
      indexNowStatus = res.status;
    } catch { /* non-fatal: prices updated regardless */ }
  }

  // skippedAmbiguous is reported, not swallowed: this guard silently shrinks
  // what the run prices, and a sudden jump is worth noticing in the logs.
  return NextResponse.json({
    hierarchyCards: all.length,
    due: targets.length,
    refreshed: looked - skippedAmbiguous,
    gradeRows: updated,
    soldRows,
    skippedIndistinguishable: skippedAmbiguous,
    indexNow: indexNowStatus,
    seconds: Math.round((Date.now() - started) / 1000),
  });
}
