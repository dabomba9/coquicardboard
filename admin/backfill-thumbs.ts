/**
 * Generate 400px WebP grid thumbnails (thumbs/<name>.webp on R2) for every card
 * image already stored under cards/. Resumable: thumbs that already exist are skipped.
 *
 *   npx tsx admin/backfill-thumbs.ts --cloud --variant mid   (900px detail-view size)
 *   npx tsx admin/backfill-thumbs.ts --cloud --dry-run
 *   npx tsx admin/backfill-thumbs.ts --cloud --limit 20
 *   npx tsx admin/backfill-thumbs.ts --cloud
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { r2Configured, uploadToR2 } from "../lib/r2-store";
import { makeVariant } from "../lib/thumb-gen";
import { variantPathFor, type Variant } from "../lib/thumbs";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

const cloud = process.argv.includes("--cloud");
const dryRun = process.argv.includes("--dry-run");
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg !== -1 ? parseInt(process.argv[limitArg + 1], 10) : undefined;
const variantArg = process.argv.indexOf("--variant");
const variant = (variantArg !== -1 ? process.argv[variantArg + 1] : "thumb") as Variant;
if (variant !== "thumb" && variant !== "mid") {
  console.error("--variant must be thumb or mid");
  process.exit(1);
}
const CONCURRENCY = 8;

if (!cloud) {
  console.error("Pass --cloud (this reads the production card list).");
  process.exit(1);
}
if (!r2Configured()) {
  console.error("R2 is not configured in .env.local.");
  process.exit(1);
}
const target = resolveTarget({ cloud });
const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });
const R2_URL = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");

async function collectOriginals(): Promise<string[]> {
  const urls = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data, error } = await db
      .from("cards")
      .select("image_url, attributes")
      .or("image_url.not.is.null,attributes->>backImage.not.is.null")
      .range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const row of data ?? []) {
      const back = (row.attributes as Record<string, unknown> | null)?.backImage;
      for (const u of [row.image_url, back]) {
        if (typeof u === "string" && u.startsWith(`${R2_URL}/cards/`)) urls.add(u);
      }
    }
    if (!data || data.length < 1000) break;
  }
  return [...urls];
}

async function main() {
  console.log(`Target: ${target.host}${dryRun ? " [DRY RUN]" : ""}`);
  const all = await collectOriginals();
  const queue = limit ? all.slice(0, limit) : all;
  console.log(`${all.length} originals on R2 · processing ${queue.length}`);

  let made = 0, existed = 0, failed = 0, bytesIn = 0, bytesOut = 0, i = 0;

  async function worker() {
    while (i < queue.length) {
      const url = queue[i++];
      const thumbPath = variantPathFor(url.slice(R2_URL.length + 1), variant);
      if (!thumbPath) { failed++; continue; }
      try {
        const head = await fetch(`${R2_URL}/${thumbPath}`, { method: "HEAD" });
        if (head.ok) { existed++; continue; }
        if (dryRun) { made++; continue; }
        const res = await fetch(url);
        if (!res.ok) throw new Error(`original ${res.status}`);
        const orig = Buffer.from(await res.arrayBuffer());
        const thumb = await makeVariant(orig, variant);
        if (!(await uploadToR2(thumbPath, thumb, "image/webp"))) throw new Error("upload failed");
        bytesIn += orig.byteLength;
        bytesOut += thumb.byteLength;
        made++;
        if (made % 100 === 0) console.log(`  …${made} made (${existed} existed, ${failed} failed)`);
      } catch (e) {
        failed++;
        console.warn(`  FAIL ${url}: ${(e as Error).message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: CONCURRENCY }, worker));
  const mb = (n: number) => (n / 1048576).toFixed(0);
  console.log(
    `\nDone.${dryRun ? " [DRY RUN]" : ""} made=${made} existed=${existed} failed=${failed}` +
      (bytesIn ? `  originals ${mb(bytesIn)}MB → thumbs ${mb(bytesOut)}MB` : "")
  );
}

main().catch((e) => { console.error(e); process.exit(1); });
