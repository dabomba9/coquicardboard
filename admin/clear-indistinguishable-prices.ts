/**
 * Clear prices on cards the matcher cannot tell from a sibling.
 *
 * fetch-ebay-prices, the nightly cron and the admin action now refuse to price
 * these, but rows written before that are still sitting there — one sibling
 * group's listings published as each member's price. Eight subsets of 1999-00
 * Ultimate Victory carried the same figure to the cent, a "1 of 1" among them
 * at $10.97.
 *
 * Uses the same indistinguishableCardIds helper the fetcher does, so the
 * cleanup and the guard can never disagree about which cards qualify.
 *
 *   npx tsx admin/clear-indistinguishable-prices.ts              # local, dry run
 *   npx tsx admin/clear-indistinguishable-prices.ts --apply
 *   npx tsx admin/clear-indistinguishable-prices.ts --cloud --apply
 *
 * A cleared row becomes a sentinel (null median, source "none"), the shape
 * fetch-ebay-prices writes for a miss, so nothing displays a value and
 * --missing-only still converges. Snapshot first with admin/snapshot-prices.ts.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { indistinguishableCardIds } from "../lib/ebay-match";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

const cloud = process.argv.includes("--cloud");
const apply = process.argv.includes("--apply");

type Card = { id: string; name: string; catalog: string; card_number: string | null };

async function main() {
  const target = resolveTarget({ cloud });
  const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });
  console.log(`Target: ${target.host}${target.isLocal ? " (local)" : " (REMOTE)"}${apply ? "" : "  [DRY RUN]"}`);

  const cards: Card[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db.from("cards")
      .select("id, name, catalog, card_number").range(from, from + 999);
    if (error) throw new Error(error.message);
    const batch = (data ?? []) as Card[];
    cards.push(...batch);
    if (batch.length < 1000) break;
  }

  const ambiguous = indistinguishableCardIds(cards);
  const byId = new Map(cards.map((c) => [c.id, c]));
  console.log(`  ${cards.length} cards · ${ambiguous.size} indistinguishable from a sibling\n`);

  const ids = [...ambiguous];
  const doomed: { card_id: string; grade_key: string; median_cents: number }[] = [];
  for (let i = 0; i < ids.length; i += 200) {
    const { data, error } = await db.from("card_prices")
      .select("card_id, grade_key, median_cents")
      .in("card_id", ids.slice(i, i + 200))
      .like("source", "ebay%")
      .not("median_cents", "is", null);
    if (error) throw new Error(error.message);
    doomed.push(...((data ?? []) as typeof doomed));
  }

  console.log(`${doomed.length} priced row(s) to clear:\n`);
  for (const r of doomed.slice(0, 20)) {
    console.log(`  $${(r.median_cents / 100).toFixed(2).padStart(9)}  ${r.grade_key.padEnd(7)} ${byId.get(r.card_id)?.name ?? r.card_id}`);
  }
  if (doomed.length > 20) console.log(`  … and ${doomed.length - 20} more`);

  if (!apply) {
    console.log("\n[DRY RUN — nothing written]");
    return;
  }

  let cleared = 0;
  for (const r of doomed) {
    const { error } = await db.from("card_prices").upsert(
      { card_id: r.card_id, grade_key: r.grade_key, median_cents: null, last_sale_cents: null,
        currency: "USD", sample_size: 0, source: "none", as_of: new Date().toISOString() },
      { onConflict: "card_id,grade_key" }
    );
    if (error) { console.log(`  ! ${r.card_id} ${r.grade_key}: ${error.message}`); continue; }
    cleared++;
  }
  console.log(`\nCleared ${cleared} of ${doomed.length}.`);
}

main().catch((e) => { console.error(e); process.exit(1); });
