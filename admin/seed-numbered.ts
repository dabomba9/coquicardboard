/**
 * Seed the MJ numbered checklist (catalog='mj-numbered') into the shared `cards`
 * table so its 122 cards reuse the holdings / want_list / card_prices / detail
 * machinery. Idempotent: upserts on slug. Run AFTER migration 0006.
 *
 *   npm run seed:numbered
 *   npx tsx admin/seed-numbered.ts
 *
 * Input is data/mj-numbered.json, built by admin/build-numbered-dataset.ts.
 * Image links are NOT derived from the JSON — a first seed leaves them null so
 * the app never renders a 404, and a re-seed carries forward whatever
 * admin/fetch-images.ts or an owner upload has already stored.
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "node:fs";
import { join } from "node:path";

config({ path: ".env.local" });

const CATALOG = "mj-numbered";
const INPUT = process.argv[2] ?? "data/mj-numbered.json";
const SLUG_PREFIX = "n";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}
const db = createClient(url, serviceKey, { auth: { persistSession: false } });

type Listing = { text: string; url: string; auction?: boolean };
type NumberedCard = {
  key: string;
  section: "silver" | "timepieces" | "wizards";
  name: string;
  cardNumber: string;
  year: number;
  manufacturer: string;
  brand: string;
  printRun: number;
  valueLabel: string | null;
  valueSuffix: string;
  valueCents: number | null;
  note: string;
  warn: string | null;
  ebayQuery: string;
  auction: boolean;
  listings: Listing[];
};
type Dataset = { snapshot: string; count: number; cards: NumberedCard[] };

/**
 * Stable slug: section + card number, never the name.
 *
 * It used to be slugify(name), which meant correcting a name changed the slug,
 * and an upsert onConflict:slug then INSERTED 122 new rows and orphaned the old
 * ones. Section and number are the card's identity and don't move, so names can
 * be fixed freely from here on.
 */
function cardSlug(section: string, cardNumber: string): string {
  return `${SLUG_PREFIX}-${section}-${cardNumber}`.toLowerCase().replace(/[^a-z0-9-]+/g, "-");
}

async function main() {
  const data: Dataset = JSON.parse(readFileSync(join(process.cwd(), INPUT), "utf8"));
  const cards = data.cards;
  console.log(
    `Seeding ${cards.length} numbered cards into cards (catalog='${CATALOG}', from ${INPUT}, snapshot ${data.snapshot})…`
  );

  const { data: existing, error: exErr } = await db
    .from("cards").select("slug, image_url, image_source, attributes").eq("catalog", CATALOG);
  if (exErr) throw exErr;
  const prevBySlug = new Map((existing ?? []).map((r) => [r.slug, r]));
  let preserved = 0;

  const seen = new Set<string>();
  const rows = cards.map((c, i) => {
    const slug = cardSlug(c.section, c.cardNumber);
    if (seen.has(slug)) throw new Error(`Duplicate slug ${slug} (card ${c.key}) — section+number must be unique`);
    seen.add(slug);

    const prev = prevBySlug.get(slug);
    const prevAttrs = (prev?.attributes ?? {}) as Record<string, unknown>;
    if (prev?.image_url) preserved++;

    return {
      catalog: CATALOG,
      tier_id: null,       // no tier: this is a checklist, not the 4-tier hierarchy
      set_id: null,        // brand lives in attributes, as with the vaults
      name: c.name,
      card_number: c.cardNumber,
      year: c.year,
      // Dataset order (Silver -> Wizards -> Timepieces) is the display order;
      // getNumberedCatalog sorts on this.
      rarity_rank: i,
      print_run: c.printRun,
      serial_numbered: true,
      is_insert: c.section !== "wizards",
      is_parallel: c.section !== "wizards",
      // Low end of the artifact's range, superseded by any card_prices row.
      catalog_value_cents: c.valueCents,
      image_url: prev?.image_url ?? null,
      image_source: prev?.image_source ?? null,
      attributes: {
        numbered_key: c.key,
        section: c.section,
        manufacturer: c.manufacturer,
        brand: c.brand,
        cardType: c.section === "wizards" ? "Base" : "Insert",
        printRun: c.printRun,
        valueLabel: c.valueLabel,
        valueSuffix: c.valueSuffix,
        note: c.note,
        warn: c.warn,
        ebayQuery: c.ebayQuery,
        auction: c.auction,
        listings: c.listings,
        snapshot: data.snapshot,
        backImage: prevAttrs.backImage ?? null,
      },
      slug,
    };
  });

  let done = 0;
  for (let i = 0; i < rows.length; i += 200) {
    const chunk = rows.slice(i, i + 200);
    const { error } = await db.from("cards").upsert(chunk, { onConflict: "slug" });
    if (error) throw error;
    done += chunk.length;
    process.stdout.write(`\r  ${done}/${rows.length}`);
  }
  process.stdout.write("\n");
  console.log(
    `Numbered seed complete.${preserved ? ` Kept ${preserved} existing image link${preserved === 1 ? "" : "s"}.` : ""}`
  );
}

main().catch((e) => { console.error("\nseed-numbered failed:", e); process.exit(1); });
