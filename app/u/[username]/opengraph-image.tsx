import { createAdminClient } from "@/lib/supabase/admin";
import { getPublicCollection } from "@/lib/queries";
import { levelFor } from "@/lib/progress";
import { catalogLabel, catalogOrder } from "@/lib/catalogs";
import { pickShowcase, profileSubtitle } from "@/lib/og-data";
import { catalogOgImage, fetchImageDataUri, profileOgImage, OG_SIZE, OG_CONTENT_TYPE } from "@/lib/og";

export const alt = "A collector profile on Coqui Cardboard";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

// Preview for shared profile links: name, level, card count and a few of their rarest pictured
// cards. Anything that goes wrong along the way falls back to the plain catalog-style card, so a
// share link never unfurls without an image.
export default async function Image({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  try {
    const data = await getPublicCollection(username);
    if (!data) return catalogOgImage("Coqui Cardboard", "Collector profiles");
    const name = data.profile?.display_name || data.profile?.username || username;
    const owned = new Set(data.holdings.map((h) => h.card_id));
    const lv = levelFor(owned.size);
    const subtitle = profileSubtitle(lv.level, lv.title, owned.size);
    const catalogs = [...(data.catalogs ?? [])].sort((a, b) => catalogOrder(a.catalog) - catalogOrder(b.catalog)).map((c) => catalogLabel(c.catalog));

    let images: string[] = [];
    if (owned.size > 0) {
      // Rarest first, so look at a generous slice and keep the first few that have an image.
      const candidates = [...data.holdings].sort((a, b) => (a.tier_id ?? 99) - (b.tier_id ?? 99)).slice(0, 24);
      const { data: rows } = await createAdminClient().from("cards").select("id, image_url").in("id", candidates.map((h) => h.card_id)).not("image_url", "is", null);
      const byId = new Map((rows ?? []).map((r: { id: string; image_url: string }) => [r.id, r.image_url]));
      const picks = pickShowcase(candidates, byId, 6);
      // Some originals can't be drawn (WebP, 404, too big); take the first four that can.
      const fetched = await Promise.all(picks.map((p) => fetchImageDataUri(p.image)));
      images = fetched.filter((x): x is string => x !== null).slice(0, 4);
    }
    return profileOgImage({ name, subtitle, detail: catalogs.length ? catalogs.join(" · ") : undefined, images });
  } catch {
    return catalogOgImage(username, "Collector profile on Coqui Cardboard");
  }
}
