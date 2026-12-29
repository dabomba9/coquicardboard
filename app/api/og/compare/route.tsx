import type { NextRequest } from "next/server";
import { getCardBySlugCached, getCardPriceDataCached } from "@/lib/queries";
import { parseCompareParam } from "@/lib/compare";
import { catalogOgImage, compareOgImage, fetchImageDataUri, type CompareOgCol } from "@/lib/og";
import { formatUsd } from "@/lib/utils";

// Preview image for /compare?cards=a,b[,c] links: the cards side by side with their names and
// headline prices. Unknown slugs are skipped; fewer than two cards falls back to a plain card.
// Cached at the CDN for an hour (the URL is the whole input), so a busy share costs one render.
export async function GET(request: NextRequest) {
  const slugs = parseCompareParam(request.nextUrl.searchParams.get("cards") ?? undefined);
  const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  try {
    const cols = (
      await Promise.all(
        slugs.map(async (slug): Promise<CompareOgCol | null> => {
          const card = await getCardBySlugCached(slug);
          if (!card) return null;
          const [{ prices }, image] = await Promise.all([
            getCardPriceDataCached(card.id),
            card.image_url ? fetchImageDataUri(card.image_url) : Promise.resolve(null),
          ]);
          const real = prices.filter((p) => p.median_cents != null).sort((a, b) => (a.grade_key === "raw" ? -1 : b.grade_key === "raw" ? 1 : 0));
          return { name: card.name, price: real[0]?.median_cents != null ? formatUsd(real[0].median_cents) : null, image };
        })
      )
    ).filter((c): c is CompareOgCol => c !== null);
    const res = cols.length >= 2 ? compareOgImage(cols) : catalogOgImage("Compare cards", "Pick two or three cards to see them side by side");
    for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
    return res;
  } catch {
    return catalogOgImage("Compare cards", "Side by side");
  }
}
