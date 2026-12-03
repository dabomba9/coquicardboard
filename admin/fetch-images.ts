/**
 * Bulk-populate card images: search the active provider (IMAGE_SEARCH_PROVIDER,
 * default duckduckgo), DOWNLOAD each image, and store it in our Supabase Storage
 * `card-images` bucket. cards.image_url then points at our own public URL.
 *
 *   npm run fetch:images              # only cards missing an image
 *   npm run fetch:images -- --force   # refetch every card
 *   npm run fetch:images -- --limit 20
 *   npm run fetch:images -- --only-ids ids.json   # just these card ids (JSON array)
 *   npm run fetch:images -- --require-number        # title must name the card number
 *
 * --require-number is for sets whose cards all share one name, where the number
 * is the only thing telling them apart (Game Action Silver #G1..#G30). Without
 * it the title matcher strips numbers — right for price comps, but it stores one
 * listing's photo as every card in the set. Costs coverage, buys correctness.
 *
 * Requires in .env.local: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 * (eBay provider also needs EBAY_CLIENT_ID / EBAY_CLIENT_SECRET.)
 */
import { config } from "dotenv";
import { readFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { searchImageCandidates, activeProvider, playerForCatalog } from "../lib/image-search";
import { downloadAndStore } from "../lib/image-store";
import { titleMatchesCard, titleHasCardNumber, titleMatchesVariant } from "../lib/ebay-match";
import { resolveTarget } from "./safety";

config({ path: ".env.local" });

const force = process.argv.includes("--force");
const includeVerified = process.argv.includes("--include-verified");
const requireNumber = process.argv.includes("--require-number");
const limitArg = process.argv.indexOf("--limit");
const limit = limitArg !== -1 ? parseInt(process.argv[limitArg + 1], 10) : undefined;
const catalogArg = process.argv.indexOf("--catalog");
const catalog = catalogArg !== -1 ? process.argv[catalogArg + 1] : undefined;
// Restrict to specific cards (e.g. the Jordan Vault cards TCDB has no scan for).
const idsArg = process.argv.indexOf("--only-ids");
const onlyIds = idsArg !== -1 ? new Set<string>(JSON.parse(readFileSync(process.argv[idsArg + 1], "utf8"))) : null;

// --cloud, matching fetch-ebay-prices and the other admin scripts. Images
// themselves go to R2 either way (lib/image-store prefers it when configured),
// so this only decides which database gets the image_url.
const cloud = process.argv.includes("--cloud");
let target: ReturnType<typeof resolveTarget>;
try {
  target = resolveTarget({ cloud });
} catch (e) {
  console.error((e as Error).message);
  process.exit(1);
}

const db = createClient(target.url, target.serviceKey, { auth: { persistSession: false } });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function main() {
  console.log(`Image provider: ${activeProvider()} · target: ${target.host}${target.isLocal ? " (local)" : " (REMOTE)"}${catalog ? ` · catalog: ${catalog}` : ""}`);
  // Page through: one select is capped at 1000 rows, which silently limited a run
  // to the first thousand imageless cards.
  type Row = { id: string; name: string; card_number: string | null; print_run: number | null; attributes: Record<string, unknown> | null; image_url: string | null; image_source: string | null; catalog: string };
  const cards: Row[] = [];
  for (let from = 0; ; from += 1000) {
    let q = db.from("cards").select("id, name, card_number, print_run, attributes, image_url, image_source, catalog").order("tier_id").order("rarity_rank").order("id");
    if (catalog) q = q.eq("catalog", catalog);
    if (!force) q = q.is("image_url", null);
    const { data, error } = await q.range(from, from + 999);
    if (error) throw error;
    cards.push(...((data as Row[]) ?? []).filter((c) => !onlyIds || onlyIds.has(c.id)));
    if (!data || data.length < 1000) break;
  }

  // --force refetches rows that already have an image, which would replace the
  // hand/vision-audited picks (image_source "verified (vision)" / "verified
  // (manual)") with a fresh search guess. Those are the expensive ones to
  // recreate, so skip them unless explicitly included.
  let candidates = cards ?? [];
  let skippedVerified = 0;
  if (force && !includeVerified) {
    const before = candidates.length;
    candidates = candidates.filter((c) => !(c.image_source ?? "").includes("verified"));
    skippedVerified = before - candidates.length;
  }

  const todo = limit ? candidates.slice(0, limit) : candidates;
  console.log(
    `Fetching images for ${todo.length} card(s)${force ? " (force)" : " (missing only)"}` +
      `${requireNumber ? ", title must name the card number" : ""}…`
  );
  if (skippedVerified) console.log(`  (skipping ${skippedVerified} vision/manually-verified image(s); pass --include-verified to overwrite them)`);

  let ok = 0, miss = 0, fail = 0;
  for (const card of todo) {
    try {
      // Only candidates whose title is this exact card. Taking the first hit stored
      // the wrong card for oddball issues (a "Team Issue" search returns Topps base).
      // A catalog-supplied query (attributes.ebayQuery) beats one derived from the
      // card name wherever sellers abbreviate the set.
      const tuned = (card.attributes?.ebayQuery as string | undefined) ?? null;
      const candidates = (await searchImageCandidates(card.name, playerForCatalog(card.catalog), tuned))
        // With --require-number the number IS the identity check, and demanding
        // every name token on top of it rejects listings that name the card
        // correctly but abbreviate the set ("Game Action Silver" with no
        // "Living Legend"). Without the flag, the name gate still does the work.
        .filter((c) => (requireNumber ? true : titleMatchesCard(c.title, card.name)))
        .filter((c) => !requireNumber || titleHasCardNumber(c.title, card.card_number))
        // The number alone does not pin the VARIANT: Game Action runs Silver
        // /230, Red /2300 and Gold /23 over the same G1-G30, so a title reading
        // "Game Action ... #G1" can be any of them. Without this a web search
        // for the Silver stored a Red stamped 0037/2300.
        .filter((c) => !requireNumber || titleMatchesVariant(c.title, card.name, card.print_run));
      if (candidates.length === 0) { miss++; console.log(`  – no match: ${card.name}`); }
      else {
        let stored: string | null = null;
        for (const c of candidates) {
          stored = await downloadAndStore(db, card.id, c.imageUrl);
          if (stored) break;
        }
        if (!stored) { fail++; console.log(`  ✗ download failed (${candidates.length} tried): ${card.name}`); }
        else {
          const { error: upErr } = await db
            .from("cards")
            .update({ image_url: stored, image_source: `${activeProvider()} (cached)` })
            .eq("id", card.id);
          if (upErr) throw upErr;
          ok++; console.log(`  ✓ ${card.name}`);
        }
      }
    } catch (e) {
      fail++; console.log(`  ✗ ${card.name}: ${(e as Error).message}`);
    }
    await sleep(500); // be gentle with the (unofficial) endpoint
  }
  console.log(`\nDone. stored=${ok} no-match=${miss} failed=${fail}`);
}

main().catch((e) => { console.error(e); process.exit(1); });
