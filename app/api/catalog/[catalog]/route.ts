import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CATALOGS } from "@/lib/catalogs";

/**
 * The slim vault catalog, as a response a CDN can hold.
 *
 * /vault reads ~12k rows to filter, sort and paginate server-side, then sends
 * the browser one 48-card page. Those rows are the single biggest draw on the
 * database: 13 paged requests of 1000 rows, about 167 MB a day, roughly 88% of
 * the project's egress on a 5 GB plan.
 *
 * The usual answer would be unstable_cache, and that is exactly what does not
 * work here. getVaultCatalog was taken out of it once already because 12k rows
 * blow the 2 MB entry cap (6a5b001), and more to the point the Data Cache is
 * not persisting on the deployment at all — `tiers` has a 24-hour TTL and still
 * ran 29 times in under two hours. The HTTP cache demonstrably does work on the
 * same deployment: robots.txt reports x-vercel-cache HIT.
 *
 * So the catalog becomes a plain cacheable GET. Nothing here varies per user,
 * which is what makes it cacheable at all: ownership is overlaid afterwards,
 * from the session, on the page.
 */

const VAULT_SLUGS = new Set(CATALOGS.filter((c) => c.kind === "vault").map((c) => c.slug));

const PAGE = 1000;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ catalog: string }> }
) {
  const { catalog } = await params;
  // Allow-list: this runs with the service-role key, so the slug must never be
  // taken at face value from the URL.
  if (!VAULT_SLUGS.has(catalog)) {
    return NextResponse.json({ error: "unknown catalog" }, { status: 404 });
  }

  const db = createAdminClient();
  const rows: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("cards")
      .select("id, slug, name, card_number, year, image_url, attributes")
      .eq("catalog", catalog)
      .order("rarity_rank")
      .range(from, from + PAGE - 1);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    const batch = data ?? [];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }

  return NextResponse.json(rows, {
    headers: {
      // An hour at the edge, a day of stale-while-revalidate: the catalog only
      // changes on a re-seed, and a stale row costs nothing — the page shows a
      // card it already showed an hour ago. max-age=0 keeps browsers out of it;
      // this is for the CDN and the server that calls it.
      "Cache-Control": "public, max-age=0, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
