/**
 * One-time migration: copy card images from Supabase Storage → Cloudflare R2
 * and update image_url (and attributes.backImage) in the database.
 *
 * Run this against the CLOUD database on December 2 (after the Supabase
 * bandwidth quota refills) so images are on R2 before the next billing cycle.
 *
 *   # Dry run — shows what would be migrated, touches nothing:
 *   npx tsx admin/migrate-to-r2.ts --cloud --dry-run
 *
 *   # Full run against cloud (resumable — skips cards already on R2):
 *   npx tsx admin/migrate-to-r2.ts --cloud
 *
 *   # Limit to first N cards (smoke test):
 *   npx tsx admin/migrate-to-r2.ts --cloud --limit 10
 *
 *   # Restrict to specific catalogs:
 *   npx tsx admin/migrate-to-r2.ts --cloud --catalogs clemente-vault,killebrew-vault
 *
 * Requires in .env.local:
 *   CLOUD_SUPABASE_URL + CLOUD_SERVICE_ROLE_KEY  (the target Supabase project)
 *   R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL
 *
 * The script is SAFE to re-run: it skips any card whose image_url already
 * starts with R2_PUBLIC_URL. Progress is printed every 25 cards.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { r2Configured, uploadToR2 } from "../lib/r2-store";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

// --- arg parsing -------------------------------------------------------
const cloud = process.argv.includes("--cloud");
const dryRun = process.argv.includes("--dry-run");
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg !== -1 ? parseInt(process.argv[limitArg + 1], 10) : undefined;
const catalogsArg = process.argv.indexOf("--catalogs");
const onlyCatalogs = catalogsArg !== -1
  ? process.argv[catalogsArg + 1].split(",").map((s) => s.trim()).filter(Boolean)
  : [];

// --- guards -----------------------------------------------------------
if (!cloud) {
  console.error("Pass --cloud to run against the production database. This script is a no-op against local.");
  process.exit(1);
}
if (!r2Configured()) {
  console.error(
    "R2 is not configured. Set R2_ACCOUNT_ID, R2_ACCESS_KEY_ID, R2_SECRET_ACCESS_KEY, R2_BUCKET, R2_PUBLIC_URL in .env.local."
  );
  process.exit(1);
}

let target: ReturnType<typeof resolveTarget>;
try {
  target = resolveTarget({ cloud });
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}
const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });
const R2_URL = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");

console.log(`Target: ${target.host}${dryRun ? " [DRY RUN]" : ""}`);
if (onlyCatalogs.length) console.log(`Catalogs: ${onlyCatalogs.join(", ")}`);

// --- helpers ----------------------------------------------------------
const EXT_BY_TYPE: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
};

async function downloadAndUpload(
  srcUrl: string,
  r2Path: string
): Promise<string | null> {
  if (dryRun) return `${R2_URL}/${r2Path}`;
  try {
    const res = await fetch(srcUrl);
    if (!res.ok) return null;
    const rawType = (res.headers.get("content-type") ?? "").split(";")[0].trim();
    const ext = EXT_BY_TYPE[rawType] ?? "jpg";
    const contentType = EXT_BY_TYPE[rawType] ? rawType : "image/jpeg";
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.byteLength === 0) return null;
    const pathWithExt = r2Path.includes(".") ? r2Path : `${r2Path}.${ext}`;
    return uploadToR2(pathWithExt, buf, contentType);
  } catch {
    return null;
  }
}

type CardRow = {
  id: string;
  slug: string;
  image_url: string | null;
  image_source: string | null;
  attributes: Record<string, unknown> | null;
  catalog: string;
};

async function fetchAll(): Promise<CardRow[]> {
  const out: CardRow[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db
      .from("cards")
      .select("id, slug, image_url, image_source, attributes, catalog")
      // Cards with a front or a back image (or both)
      .or("image_url.not.is.null,attributes->>backImage.not.is.null")
      .range(from, from + 999);
    if (onlyCatalogs.length) q = q.in("catalog", onlyCatalogs);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    out.push(...((data as CardRow[]) ?? []));
    if (!data || data.length < 1000) break;
  }
  return out;
}

// --- main -------------------------------------------------------------
async function main() {
  const allCards = await fetchAll();

  // Skip cards already migrated (image_url already points at R2)
  const todo = allCards.filter((c) => {
    const frontDone = !c.image_url || c.image_url.startsWith(R2_URL);
    const back = c.attributes?.backImage;
    const backDone = !back || (typeof back === "string" && back.startsWith(R2_URL));
    return !(frontDone && backDone);
  });

  const toProcess = limit ? todo.slice(0, limit) : todo;
  console.log(`Found ${allCards.length} cards with images · ${toProcess.length} need migrating`);
  if (toProcess.length === 0) { console.log("Nothing to do — all images already on R2."); return; }

  let ok = 0, backs = 0, skippedFront = 0, fail = 0;

  for (const card of toProcess) {
    try {
      const update: Record<string, unknown> = {};

      // --- front image ---
      const frontAlreadyR2 = !card.image_url || card.image_url.startsWith(R2_URL);
      if (!frontAlreadyR2 && card.image_url) {
        const r2Url = await downloadAndUpload(card.image_url, `cards/${card.id}`);
        if (r2Url) {
          update.image_url = r2Url;
          update.image_source = card.image_source; // preserve provenance
        } else {
          fail++;
          console.warn(`  FAIL front: ${card.slug}`);
          continue;
        }
      } else {
        skippedFront++;
      }

      // --- back image (attributes.backImage) ---
      const back = card.attributes?.backImage;
      if (typeof back === "string" && back && !back.startsWith(R2_URL)) {
        const r2Back = await downloadAndUpload(back, `cards/${card.id}-back`);
        if (r2Back) {
          update.attributes = { ...(card.attributes ?? {}), backImage: r2Back };
          backs++;
        }
        // A failed back doesn't block the front — log and continue
        else console.warn(`  FAIL back: ${card.slug}`);
      }

      if (Object.keys(update).length > 0) {
        if (!dryRun) {
          const { error } = await db.from("cards").update(update).eq("id", card.id);
          if (error) { fail++; console.warn(`  DB error: ${card.slug}: ${error.message}`); continue; }
        }
        ok++;
        if (ok % 25 === 0) console.log(`  …${ok} migrated (${backs} backs)`);
      }
    } catch (e) {
      fail++;
      console.warn(`  Exception: ${card.slug}:`, (e as Error).message);
    }
  }

  console.log(
    `\nDone.${dryRun ? " [DRY RUN — no changes written]" : ""}` +
    `\n  migrated=${ok}  backs=${backs}  front-already-r2=${skippedFront}  failed=${fail}`
  );
  if (fail > 0) console.log("  Re-run to retry failed cards (already-migrated ones are skipped).");
}

main().catch((e) => { console.error(e); process.exit(1); });
