/**
 * Publish every vault catalog to R2 as catalog/<slug>.json (what the nightly cron does).
 * Run once after deploying the reader, or after a re-seed, to avoid waiting for the cron.
 *
 *   npx tsx admin/publish-vault-snapshots.ts --cloud
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { CATALOGS } from "../lib/catalogs";
import { r2Configured } from "../lib/r2-store";
import { fetchVaultRows, publishVaultSnapshot } from "../lib/vault-snapshot";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

if (!process.argv.includes("--cloud")) {
  console.error("Pass --cloud (this reads the production catalog).");
  process.exit(1);
}
if (!r2Configured()) {
  console.error("R2 is not configured in .env.local.");
  process.exit(1);
}

const target = resolveTarget({ cloud: true });
const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });

async function main() {
  console.log(`Target: ${target.host}`);
  for (const { slug } of CATALOGS.filter((c) => c.kind === "vault")) {
    const rows = await fetchVaultRows(db, slug);
    const ok = await publishVaultSnapshot(slug, rows);
    console.log(`  ${slug}: ${rows.length} rows ${ok ? "published" : "NOT published"}`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
