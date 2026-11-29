import "server-only";
import { createClient } from "@/lib/supabase/server";
import { NUMBERED_CATALOG as CATALOG, type NumberedAttrs } from "@/lib/checklist-types";

// The MJ numbered checklist: three serial-numbered Jordan sets seeded into the
// shared `cards` table (catalog='mj-numbered', migration 0006 + seed-numbered).
// Ownership of a catalog card is a `holdings` row, exactly like every other
// catalog; rows the owner adds themselves live in `user_cards` (migration 0009).

export type {
  NumberedSection,
  ChecklistListing,
  NumberedAttrs,
  ChecklistPhoto,
  ChecklistItem,
  ChecklistFilter,
} from "@/lib/checklist-types";
export {
  NUMBERED_CATALOG,
  NUMBERED_SECTIONS,
  CHECKLIST_FILTERS,
  ebayLinks,
} from "@/lib/checklist-types";

export type NumberedCardRow = {
  id: string;
  slug: string;
  name: string | null;
  card_number: string | null;
  year: number | null;
  image_url: string | null;
  print_run: number | null;
  catalog_value_cents: number | null;
  attributes: NumberedAttrs;
};

export type UserCardRow = {
  id: string;
  catalog: string;
  name: string;
  card_number: string | null;
  year: number | null;
  print_run: number | null;
  note: string | null;
  value_cents: number | null;
  ebay_query: string | null;
  owned: boolean;
  sort_order: number;
};

export type PhotoRow = {
  id: string;
  card_id: string | null;
  user_card_id: string | null;
  public_url: string;
  storage_path: string;
  kind: string;
  caption: string | null;
};

/** The 122 seeded checklist cards, in dataset order (rarity_rank). */
export async function getNumberedCatalog(): Promise<NumberedCardRow[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cards")
    .select("id, slug, name, card_number, year, image_url, print_run, catalog_value_cents, attributes")
    .eq("catalog", CATALOG)
    .order("rarity_rank");
  if (error) throw error;
  return (data as NumberedCardRow[]) ?? [];
}

/** Rows the signed-in owner added themselves. RLS scopes this to them. */
export async function getMyUserCards(catalog = CATALOG): Promise<UserCardRow[]> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_cards")
    .select("id, catalog, name, card_number, year, print_run, note, value_cents, ebay_query, owned, sort_order")
    .eq("catalog", catalog)
    .order("sort_order")
    .order("created_at");
  return (data as UserCardRow[]) ?? [];
}

/** The owner's uploaded photos, keyed by what they hang off. */
export async function getMyPhotos(): Promise<{
  byCard: Map<string, PhotoRow[]>;
  byUserCard: Map<string, PhotoRow[]>;
}> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("user_card_photos")
    .select("id, card_id, user_card_id, public_url, storage_path, kind, caption")
    .order("created_at");
  const rows = (data as PhotoRow[]) ?? [];
  const byCard = new Map<string, PhotoRow[]>();
  const byUserCard = new Map<string, PhotoRow[]>();
  for (const p of rows) {
    const target = p.card_id ? byCard : byUserCard;
    const key = p.card_id ?? p.user_card_id;
    if (!key) continue;
    const list = target.get(key);
    if (list) list.push(p);
    else target.set(key, [p]);
  }
  return { byCard, byUserCard };
}
