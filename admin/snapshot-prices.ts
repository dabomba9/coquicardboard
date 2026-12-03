/**
 * Copy card_prices rows to a JSON file before a bulk correction overwrites them.
 *
 * A re-price is not reversible from the data itself: the new value comes from
 * whatever eBay is asking today, so the old one is gone the moment it is
 * written. Taking a copy first is what makes a bad bulk run undoable.
 *
 *   npx tsx admin/snapshot-prices.ts --cloud --name-like "%Row %"
 *   npx tsx admin/snapshot-prices.ts --cloud --serial-only
 *
 * Files land in admin/snapshots/, which is git-ignored — this is database
 * state, not source.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { writeFileSync, mkdirSync } from "node:fs";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

const cloud = process.argv.includes("--cloud");
const serialOnly = process.argv.includes("--serial-only");
const nameArg = process.argv.indexOf("--name-like");
const nameLike = nameArg !== -1 ? process.argv[nameArg + 1] : null;

async function main() {
  const target = resolveTarget({ cloud });
  const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });

  let q = db
    .from("card_prices")
    .select("card_id, grade_key, median_cents, last_sale_cents, currency, sample_size, source, as_of, cards!inner(name, catalog, serial_numbered)")
    .like("source", "ebay%")
    .not("median_cents", "is", null)
    .limit(20000);
  if (serialOnly) q = q.eq("cards.serial_numbered", true);
  if (nameLike) q = q.ilike("cards.name", nameLike);

  const { data, error } = await q;
  if (error) throw new Error(error.message);

  mkdirSync("admin/snapshots", { recursive: true });
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const tag = serialOnly ? "serial" : nameLike ? "namelike" : "all";
  const path = `admin/snapshots/card-prices-${tag}-${target.isLocal ? "local" : "cloud"}-${stamp}.json`;
  writeFileSync(path, JSON.stringify({ takenAt: new Date().toISOString(), target: target.host, filter: { serialOnly, nameLike }, rows: data }, null, 2));

  console.log(`Target: ${target.host}${target.isLocal ? " (local)" : " (REMOTE)"}`);
  console.log(`  rows: ${data?.length ?? 0}`);
  console.log(`  file: ${path}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
