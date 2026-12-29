import type { NextRequest } from "next/server";
import { getPublicCollection } from "@/lib/queries";
import { badgeImage } from "@/lib/og";
import { isSafeUsername, pickBadgeCatalog } from "@/lib/badge";

// A small PNG showing a public collector's progress in one catalog, for pasting into forums, blogs and
// READMEs (see the "Share a progress badge" box on the profile page). Private or unknown profiles, and
// profiles with nothing owned, get the plain brand badge rather than a broken image. Cached at the CDN
// for an hour; the URL (username + catalog) is the whole input.
export async function GET(request: NextRequest, { params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const headers = { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" };
  let badge = null;
  if (isSafeUsername(username)) {
    try {
      const data = await getPublicCollection(username);
      if (data) {
        const catalogs = data.catalogs?.length
          ? data.catalogs
          : [{ catalog: "mj-hierarchy", owned_cards: data.tiers.reduce((s, t) => s + t.owned_cards, 0), total_cards: data.tiers.reduce((s, t) => s + t.total_cards, 0) }];
        badge = pickBadgeCatalog(catalogs, request.nextUrl.searchParams.get("c"));
      }
    } catch {
      badge = null;
    }
  }
  const res = badgeImage(badge);
  for (const [k, v] of Object.entries(headers)) res.headers.set(k, v);
  return res;
}
