import type { SupabaseClient } from "@supabase/supabase-js";
import { matcherIdentity } from "@/lib/ebay-match";

/**
 * Should this card be priced from listings at all?
 *
 * A card whose matcher identity is shared with a sibling cannot be told apart
 * from it by any title, so a median built from those listings describes the
 * group rather than the card. See indistinguishableCardIds in lib/ebay-match
 * for how the collision arises and why a stricter matcher cannot fix it.
 *
 * The bulk fetcher has every card in memory and uses the set-based helper
 * instead; this is for the paths that handle one card at a time — the nightly
 * cron and the admin re-price action.
 */
export async function hasIndistinguishableSibling(
  db: SupabaseClient,
  card: { id: string; name: string; catalog: string; card_number: string | null }
): Promise<boolean> {
  if (!card.card_number) return false;

  const { data, error } = await db
    .from("cards")
    .select("id, name, catalog, card_number")
    .eq("catalog", card.catalog)
    .eq("card_number", card.card_number)
    .neq("id", card.id)
    .limit(200);
  // On a lookup failure, price the card rather than silently dropping it: the
  // old behaviour is wrong for a minority of cards, refusing everything would
  // be wrong for all of them.
  if (error || !data?.length) return false;

  const mine = matcherIdentity(card.name, card.catalog, card.card_number);
  return (data as { id: string; name: string; catalog: string; card_number: string | null }[]).some(
    (s) => matcherIdentity(s.name, s.catalog, s.card_number) === mine
  );
}
