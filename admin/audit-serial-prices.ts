/**
 * Re-check eBay prices on SERIAL-NUMBERED cards under the strict matcher.
 *
 * Why this exists: priceFromListings used to accept a listing whose title named
 * no card number ("can't contradict us"), which is right for a base card where
 * strays average out, and wrong for a /230 where one stray IS the median. MJx
 * Timepieces Bronze #3 was published at $223.23 — the median of its own listing
 * ($999.99), one for card #78 whose bare trailing number read as unnumbered
 * ($119.00), and one unnumbered ($223.23). Only the first was the card.
 *
 * admin/fetch-ebay-prices.ts now passes the strict option for serial-numbered
 * cards, but that only governs NEW writes. Rows priced before that change still
 * carry whatever the loose matcher produced. This re-prices exactly those rows.
 *
 *   npx tsx admin/audit-serial-prices.ts                 # local, dry run
 *   npx tsx admin/audit-serial-prices.ts --apply         # local, write
 *   npx tsx admin/audit-serial-prices.ts --cloud         # cloud, dry run
 *   npx tsx admin/audit-serial-prices.ts --cloud --apply # cloud, write
 *
 * A row the strict matcher can no longer confirm becomes a sentinel (null
 * median, source "none"), the same shape fetch-ebay-prices writes for a miss, so
 * nothing displays a value and --missing-only still converges. price_history is
 * REPORTED, never touched: those points are equally suspect but deleting history
 * is irreversible and is a separate decision.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { searchEbayListings } from "../lib/ebay";
import { priceFromListings } from "../lib/ebay-match";
import { buildQuery, playerForCatalog } from "../lib/image-search";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

const cloud = process.argv.includes("--cloud");
const apply = process.argv.includes("--apply");

// Same ladder fetch-ebay-prices uses, so a re-check asks eBay the same question.
const GRADE_SUFFIX: Record<string, string> = {
  raw: "",
  PSA10: "PSA 10",
  PSA9: "PSA 9",
  "BGS9.5": "BGS 9.5",
};

/**
 * "BGS95" is a legacy key. GRADES() only ever emits "BGS9.5", so the normal
 * fetcher never revisits a BGS95 row — and gradeMatches parses it as grader
 * "bgs" + number "95", testing titles for "BGS 95" instead of "BGS 9.5", which
 * no listing says. Those rows are therefore both unmaintainable and matched
 * against nonsense. Normalising here keeps the audit honest; whether the rows
 * should be re-keyed or dropped is a separate decision, so --apply leaves them.
 */
const normalizeGrade = (k: string) => (k === "BGS95" ? "BGS9.5" : k);
const isLegacyGrade = (k: string) => k === "BGS95";

type Row = {
  card_id: string;
  grade_key: string;
  median_cents: number;
  sample_size: number | null;
  cards: {
    name: string;
    catalog: string;
    card_number: string | null;
    print_run: number | null;
  };
};

const money = (c: number | null) => (c === null ? "—" : `$${(c / 100).toFixed(2)}`);

async function main() {
  const target = resolveTarget({ cloud });
  const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });
  console.log(`Target: ${target.host}${target.isLocal ? " (local)" : " (REMOTE)"}${apply ? "" : "  [DRY RUN]"}`);

  const { data, error } = await db
    .from("card_prices")
    .select("card_id, grade_key, median_cents, sample_size, cards!inner(name, catalog, card_number, print_run)")
    .like("source", "ebay%")
    .not("median_cents", "is", null)
    .eq("cards.serial_numbered", true)
    .limit(20000);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as unknown as Row[];
  console.log(`${rows.length} eBay price row(s) on serial-numbered cards to re-check\n`);

  // Counts by what the re-check actually proves:
  //   MATCHER — loose still prices it, strict does not. The stored price came
  //             from listings that aren't this card: the bug, caught.
  //   THIN    — neither prices it. Supply moved, not the matcher's doing.
  //   DRIFT   — both price it the same. These are asking prices on live
  //             listings, so a different number than the stored one is ordinary
  //             churn and says nothing about matching.
  //   TIGHTEN — both price it, but strict differs from loose: strays were
  //             dragging the median.
  const tally = { MATCHER: 0, THIN: 0, DRIFT: 0, TIGHTEN: 0 };
  let failed = 0, legacy = 0;
  const losses: Row[] = [];

  for (const r of rows) {
    const c = r.cards;
    const gradeKey = normalizeGrade(r.grade_key);
    const suffix = GRADE_SUFFIX[gradeKey] ?? "";
    const base = buildQuery(c.name, playerForCatalog(c.catalog));
    const query = suffix ? `${base} ${suffix}` : base;

    let loose: { medianCents: number; count: number } | null = null;
    let strict: { medianCents: number; count: number } | null = null;
    try {
      // One request, both matchers — the only difference is the strict option,
      // so any divergence is the matcher and not the market.
      const listings = await searchEbayListings(query);
      loose = priceFromListings(listings, c.name, gradeKey, 3);
      strict = priceFromListings(listings, c.name, gradeKey, 3, {
        cardNumber: c.card_number,
        printRun: c.print_run,
      });
    } catch (e) {
      failed++;
      console.log(`  ERR     ${c.name} [${r.grade_key}]: ${(e as Error).message}`);
      continue;
    }

    const verdict = !strict ? (loose ? "MATCHER" : "THIN")
      : loose && loose.medianCents !== strict.medianCents ? "TIGHTEN"
      : "DRIFT";
    tally[verdict]++;
    if (isLegacyGrade(r.grade_key)) legacy++;

    console.log(
      `  ${verdict.padEnd(7)} stored ${money(r.median_cents).padStart(9)}` +
      ` | loose ${(loose ? money(loose.medianCents) : "none").padStart(9)}` +
      ` | strict ${(strict ? money(strict.medianCents) : "none").padStart(9)}` +
      `  ${c.name} [${r.grade_key}]${isLegacyGrade(r.grade_key) ? " (legacy key)" : ""}`
    );

    // Legacy-key rows are reported but never written: re-keying them could
    // collide with a real BGS9.5 row for the same card.
    if (!apply || isLegacyGrade(r.grade_key)) {
      if (!strict) losses.push(r);
      continue;
    }

    if (!strict) {
      losses.push(r);
      await db.from("card_prices").upsert(
        { card_id: r.card_id, grade_key: r.grade_key, median_cents: null, last_sale_cents: null,
          currency: "USD", sample_size: 0, source: "none", as_of: new Date().toISOString() },
        { onConflict: "card_id,grade_key" }
      );
    } else {
      await db.from("card_prices").upsert(
        { card_id: r.card_id, grade_key: r.grade_key, median_cents: strict.medianCents,
          last_sale_cents: strict.medianCents, currency: "USD", sample_size: strict.count,
          source: "ebay (asking)", as_of: new Date().toISOString() },
        { onConflict: "card_id,grade_key" }
      );
    }
  }

  // price_history for the rows we just invalidated — reported only.
  let historyPoints = 0;
  for (const r of losses) {
    const { count } = await db
      .from("price_history")
      .select("id", { count: "exact", head: true })
      .eq("card_id", r.card_id)
      .eq("grade_key", r.grade_key)
      .eq("source", "ebay");
    historyPoints += count ?? 0;
  }

  console.log(
    `\nDone.${apply ? "" : " [DRY RUN — nothing written]"}` +
    `\n  matcher-caught=${tally.MATCHER}  tightened=${tally.TIGHTEN}` +
    `  thin-supply=${tally.THIN}  unchanged-by-matcher=${tally.DRIFT}  errors=${failed}`
  );
  if (legacy > 0) {
    console.log(`  ${legacy} row(s) use the legacy BGS95 key — reported above, never written. They need re-keying or dropping.`);
  }
  if (historyPoints > 0) {
    console.log(
      `  ${historyPoints} price_history point(s) belong to the ${losses.length} unpriced row(s) above and were NOT touched.`
    );
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
