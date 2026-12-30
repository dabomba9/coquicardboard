import "server-only";
import { isAdmin } from "@/lib/admin";
import { CATALOGS } from "@/lib/catalogs";
import { rankByPeople } from "@/lib/popular";
import { createAdminClient } from "@/lib/supabase/admin";

// Catalog gaps and popular cards for /admin/analytics, from our own database.
// Service-role reads: only call after isAdmin() has passed.

export type CatalogHealth = { label: string; cards: number; noImage: number; noPrice: number };
export type PopularCard = { slug: string; name: string; people: number };

export async function getCatalogHealth(): Promise<CatalogHealth[]> {
  const db = createAdminClient();
  const head = { count: "exact", head: true } as const;
  const count = async (q: PromiseLike<{ count: number | null; error: { message: string } | null }>) => {
    const { count, error } = await q;
    if (error) throw new Error(error.message);
    return count ?? 0;
  };
  const rows = await Promise.all(
    CATALOGS.map(async (c) => {
      const [cards, noImage, priced] = await Promise.all([
        count(db.from("cards").select("id", head).eq("catalog", c.slug)),
        count(db.from("cards").select("id", head).eq("catalog", c.slug).is("image_url", null)),
        count(db.from("cards").select("id, card_prices!inner(card_id)", head).eq("catalog", c.slug).eq("card_prices.grade_key", "raw").not("card_prices.median_cents", "is", null)),
      ]);
      return { label: c.label, cards, noImage, noPrice: cards - priced };
    })
  );
  return rows.filter((r) => r.cards > 0);
}

/** What other people want and own. Admin accounts are left out so your own lists don't drown them. */
export async function getPopularCards(): Promise<{ wanted: PopularCard[]; owned: PopularCard[] }> {
  const db = createAdminClient();
  const { data: auth, error } = await db.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (error) throw error;
  const admins = new Set(auth.users.filter((u) => isAdmin(u.email)).map((u) => u.id));

  const all = async (table: "want_list" | "holdings") => {
    const out: { user_id: string; card_id: string }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data, error } = await db.from(table).select("user_id, card_id").order("user_id").order("card_id").range(from, from + 999);
      if (error) throw new Error(error.message);
      out.push(...((data as { user_id: string; card_id: string }[]) ?? []));
      if ((data?.length ?? 0) < 1000) return out;
    }
  };
  const [wantRows, ownRows] = await Promise.all([all("want_list"), all("holdings")]);
  const wanted = rankByPeople(wantRows, admins);
  const owned = rankByPeople(ownRows, admins);

  const ids = [...new Set([...wanted, ...owned].map((p) => p.cardId))];
  const { data: cards } = ids.length ? await db.from("cards").select("id, slug, name").in("id", ids) : { data: [] };
  const byId = new Map(((cards ?? []) as { id: string; slug: string; name: string }[]).map((c) => [c.id, c]));
  const named = (list: typeof wanted) => list.flatMap((p) => (byId.has(p.cardId) ? [{ slug: byId.get(p.cardId)!.slug, name: byId.get(p.cardId)!.name, people: p.people }] : []));
  return { wanted: named(wanted), owned: named(owned) };
}
