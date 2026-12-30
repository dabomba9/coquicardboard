import "server-only";
import { accessToken, type GaConfig } from "@/lib/ga-report";

// Google search terms from Search Console, using the same Google login as the Analytics panels.
// Needs the webmasters.readonly scope (re-run admin/ga-authorize.ts) and the "Google Search
// Console API" enabled in that Cloud project. Until then the panel says so.

export type SearchRow = { key: string; clicks: number; impressions: number; position: number };
export type SearchTerms = { ok: true; queries: SearchRow[]; pages: SearchRow[] } | { ok: false; reason: string };

const SITE = process.env.SEARCH_CONSOLE_SITE ?? "sc-domain:coquicardboard.com";

export async function getSearchTerms(c: GaConfig, days: number): Promise<SearchTerms> {
  const iso = (ago: number) => new Date(Date.now() - ago * 86_400_000).toISOString().slice(0, 10);
  try {
    const token = await accessToken(c);
    const query = async (dimension: "query" | "page"): Promise<SearchRow[] | number> => {
      const res = await fetch(`https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(SITE)}/searchAnalytics/query`, {
        method: "POST",
        headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
        body: JSON.stringify({ startDate: iso(days + 2), endDate: iso(0), dimensions: [dimension], rowLimit: 15 }),
        cache: "no-store",
      });
      if (!res.ok) return res.status;
      const j = (await res.json()) as { rows?: { keys: string[]; clicks: number; impressions: number; position: number }[] };
      return (j.rows ?? []).map((r) => ({ key: r.keys[0], clicks: r.clicks, impressions: r.impressions, position: r.position }));
    };
    const [queries, pages] = await Promise.all([query("query"), query("page")]);
    if (typeof queries === "number" || typeof pages === "number") {
      const status = typeof queries === "number" ? queries : pages;
      return { ok: false, reason: status === 403 ? "Not connected yet. Google needs your one-time permission to read Search Console (see docs/analytics-setup.md)." : `Search Console error ${status}.` };
    }
    return { ok: true, queries, pages };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "Couldn't reach Search Console." };
  }
}
