import "server-only";
import { createSign } from "node:crypto";
import { clicksBySlug, cardViews, compareCatalogs, groupBySection, mergePeriods, parseRows, pctChange, type CatalogRow, type GaReport } from "@/lib/ga-format";
import { createAdminClient } from "@/lib/supabase/admin";

// Reads Google Analytics 4 through the Data API for /admin/analytics.
//
// Needs two server env vars (never NEXT_PUBLIC):
//   GA_PROPERTY_ID            numeric GA4 property id (Admin → Property settings)
//   GA_SERVICE_ACCOUNT_JSON   the service-account key JSON (raw, or base64 of it), for a
//                             service account added as a Viewer on that property.
// No googleapis dependency: the service-account JWT is signed with node:crypto.

export type AnalyticsSummary = {
  days: number;
  totals: { users: number; sessions: number; views: number; avgSessionSeconds: number; prevUsers: number; prevViews: number };
  daily: { date: string; users: number; views: number }[];
  pages: { path: string; views: number; users: number }[];
  sources: { source: string; sessions: number }[];
  countries: { country: string; users: number }[];
  sections: { section: string; views: number; users: number }[];
  catalogs: CatalogRow[];
  visitorTypes: { type: string; users: number }[];
  devices: { device: string; users: number }[];
  landingPages: { path: string; sessions: number }[];
  topCards: { slug: string; name: string; setName: string | null; views: number; clicks: number; gaps: string[] }[];
  searches: { top: { term: string; count: number }[]; noResults: { term: string; count: number }[] };
  ebay: { clicks: number; prevClicks: number; change: number | null; cardViews: number; clickRate: number | null };
};

// Card names for the "top cards" table. Falls back to the slug if the lookup fails.
async function cardNames(slugs: string[]): Promise<Map<string, { name: string; setName: string | null; gaps: string[] }>> {
  const out = new Map<string, { name: string; setName: string | null; gaps: string[] }>();
  if (slugs.length === 0) return out;
  try {
    const { data } = await createAdminClient().from("cards").select("slug, name, image_url, sets(name), card_prices(median_cents)").in("slug", slugs);
    for (const r of (data ?? []) as unknown as { slug: string; name: string | null; image_url: string | null; card_prices: { median_cents: number | null }[] | null; sets: { name: string } | { name: string }[] | null }[]) {
      const set = Array.isArray(r.sets) ? r.sets[0] : r.sets;
      const gaps = [...(r.image_url ? [] : ["no image"]), ...(r.card_prices?.some((p) => p.median_cents != null) ? [] : ["no price"])];
      out.set(r.slug, { name: r.name ?? r.slug, setName: set?.name ?? null, gaps });
    }
  } catch { /* names are a nicety */ }
  return out;
}

export type GaConfig =
  | { kind: "service"; propertyId: string; clientEmail: string; privateKey: string }
  | { kind: "oauth"; propertyId: string; clientId: string; clientSecret: string; refreshToken: string };

export function readGaConfig(): { ok: true; config: GaConfig } | { ok: false; missing: string[] } {
  const propertyId = (process.env.GA_PROPERTY_ID ?? "").replace(/^properties\//, "").trim();
  // Preferred: the owner's own Google login (see admin/ga-authorize.ts).
  const { GA_OAUTH_CLIENT_ID: clientId, GA_OAUTH_CLIENT_SECRET: clientSecret, GA_OAUTH_REFRESH_TOKEN: refreshToken } = process.env;
  if (propertyId && clientId && clientSecret && refreshToken) {
    return { ok: true, config: { kind: "oauth", propertyId, clientId, clientSecret, refreshToken } };
  }
  const raw = (process.env.GA_SERVICE_ACCOUNT_JSON ?? "").trim();
  const missing: string[] = [];
  if (!propertyId) missing.push("GA_PROPERTY_ID");
  if (!raw) missing.push("GA_OAUTH_CLIENT_ID / GA_OAUTH_CLIENT_SECRET / GA_OAUTH_REFRESH_TOKEN (or GA_SERVICE_ACCOUNT_JSON)");
  if (missing.length) return { ok: false, missing };
  try {
    const text = raw.startsWith("{") ? raw : Buffer.from(raw, "base64").toString("utf8");
    const key = JSON.parse(text) as { client_email?: string; private_key?: string };
    if (!key.client_email || !key.private_key) return { ok: false, missing: ["GA_SERVICE_ACCOUNT_JSON (no client_email / private_key)"] };
    return { ok: true, config: { kind: "service", propertyId, clientEmail: key.client_email, privateKey: key.private_key.replace(/\\n/g, "\n") } };
  } catch {
    return { ok: false, missing: ["GA_SERVICE_ACCOUNT_JSON (not valid JSON)"] };
  }
}

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

let cached: { token: string; exp: number } | null = null;

export async function accessToken(c: GaConfig): Promise<string> {
  if (cached && cached.exp > Date.now() + 60_000) return cached.token;
  if (c.kind === "oauth") {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "refresh_token", client_id: c.clientId, client_secret: c.clientSecret, refresh_token: c.refreshToken }),
      cache: "no-store",
    });
    if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Re-run admin/ga-authorize.ts to re-authorize.`);
    const j = (await res.json()) as { access_token: string; expires_in: number };
    cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
    return j.access_token;
  }
  const now = Math.floor(Date.now() / 1000);
  const header = b64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = b64url(JSON.stringify({
    iss: c.clientEmail,
    scope: "https://www.googleapis.com/auth/analytics.readonly",
    aud: "https://oauth2.googleapis.com/token",
    iat: now,
    exp: now + 3600,
  }));
  const sig = createSign("RSA-SHA256").update(`${header}.${claims}`).sign(c.privateKey);
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer", assertion: `${header}.${claims}.${b64url(sig)}` }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google sign-in failed (${res.status}). Check the service account key.`);
  const j = (await res.json()) as { access_token: string; expires_in: number };
  cached = { token: j.access_token, exp: Date.now() + j.expires_in * 1000 };
  return j.access_token;
}

/** `endDaysAgo: 1` reports whole days only, ending yesterday (used by the weekly email). */
export async function getAnalyticsSummary(c: GaConfig, days: number, { endDaysAgo = 0 } = {}): Promise<AnalyticsSummary> {
  const token = await accessToken(c);
  // Both periods are exactly `days` long, so the comparison is like for like.
  const range = { startDate: `${days - 1 + endDaysAgo}daysAgo`, endDate: `${endDaysAgo}daysAgo` };
  const prev = { startDate: `${days * 2 - 1 + endDaysAgo}daysAgo`, endDate: `${days + endDaysAgo}daysAgo` };
  const desc = (name: string) => [{ metric: { metricName: name }, desc: true }];

  const body = {
    requests: [
      { dateRanges: [range, prev], metrics: [{ name: "activeUsers" }, { name: "sessions" }, { name: "screenPageViews" }, { name: "averageSessionDuration" }] },
      { dateRanges: [range], dimensions: [{ name: "date" }], metrics: [{ name: "activeUsers" }, { name: "screenPageViews" }], orderBys: [{ dimension: { dimensionName: "date" } }] },
      { dateRanges: [range], dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }, { name: "activeUsers" }], orderBys: desc("screenPageViews"), limit: 300 },
      { dateRanges: [range], dimensions: [{ name: "sessionSourceMedium" }], metrics: [{ name: "sessions" }], orderBys: desc("sessions"), limit: 10 },
      { dateRanges: [range], dimensions: [{ name: "country" }], metrics: [{ name: "activeUsers" }], orderBys: desc("activeUsers"), limit: 8 },
    ],
  };
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${c.propertyId}:batchRunReports`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  if (!res.ok) {
    const t = await res.text();
    if (res.status === 403) throw new Error("Google Analytics refused access. Add the service account's email as a Viewer on the GA4 property, and enable the Google Analytics Data API for its Google Cloud project.");
    throw new Error(`Google Analytics error ${res.status}: ${t.slice(0, 200)}`);
  }
  const { reports } = (await res.json()) as { reports: GaReport[] };

  // Second batch (the API allows 5 reports per call): catalog/card page views for both periods,
  // and eBay-click events by page and in total. ebay_click is attributed to the page it was
  // clicked on, so no GA custom dimensions are needed.
  const eventIs = (value: string) => ({ filter: { fieldName: "eventName", stringFilter: { matchType: "EXACT", value } } });
  const clickFilter = eventIs("ebay_click");
  const res2 = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${c.propertyId}:batchRunReports`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      requests: [
        { dateRanges: [range, prev], dimensions: [{ name: "pagePath" }], metrics: [{ name: "screenPageViews" }], orderBys: desc("screenPageViews"), limit: 1000 },
        { dateRanges: [range], dimensions: [{ name: "pagePath" }], metrics: [{ name: "eventCount" }], dimensionFilter: clickFilter, orderBys: desc("eventCount"), limit: 200 },
        { dateRanges: [range, prev], metrics: [{ name: "eventCount" }], dimensionFilter: clickFilter },
        { dateRanges: [range], dimensions: [{ name: "searchTerm" }], metrics: [{ name: "eventCount" }], dimensionFilter: eventIs("search"), orderBys: desc("eventCount"), limit: 12 },
        { dateRanges: [range], dimensions: [{ name: "searchTerm" }], metrics: [{ name: "eventCount" }], dimensionFilter: eventIs("search_no_results"), orderBys: desc("eventCount"), limit: 12 },
      ],
    }),
    cache: "no-store",
  });
  const reports2 = res2.ok ? ((await res2.json()) as { reports: GaReport[] }).reports : [];
  // Third batch: who visits and where they arrive. A failure here only empties these panels.
  const res3 = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${c.propertyId}:batchRunReports`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      requests: [
        { dateRanges: [range], dimensions: [{ name: "newVsReturning" }], metrics: [{ name: "activeUsers" }], orderBys: desc("activeUsers") },
        { dateRanges: [range], dimensions: [{ name: "deviceCategory" }], metrics: [{ name: "activeUsers" }], orderBys: desc("activeUsers") },
        { dateRanges: [range], dimensions: [{ name: "landingPage" }], metrics: [{ name: "sessions" }], orderBys: desc("sessions"), limit: 10 },
      ],
    }),
    cache: "no-store",
  });
  const reports3 = res3.ok ? ((await res3.json()) as { reports: GaReport[] }).reports : [];
  const named = (report: GaReport | undefined) => parseRows(report).filter((r) => r.dims[0] && r.dims[0] !== "(not set)");
  const periodPages = mergePeriods(parseRows(reports2[0]));
  const clicks = clicksBySlug(parseRows(reports2[1]));
  const clickTotals = parseRows(reports2[2]);
  const clicksNow = clickTotals.find((r) => r.dims[0] === "date_range_0")?.mets[0] ?? 0;
  const clicksPrev = clickTotals.find((r) => r.dims[0] === "date_range_1")?.mets[0] ?? 0;

  const views = cardViews(periodPages);
  const totalCardViews = views.reduce((n, v) => n + v.views, 0);
  // Top cards by views, plus any card with eBay clicks that isn't in the top views.
  const slugs = [...new Set([...views.slice(0, 12).map((v) => v.slug), ...[...clicks.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k]) => k)])];
  const names = await cardNames(slugs);
  const viewsBySlug = new Map(views.map((v) => [v.slug, v.views]));
  const topCards = slugs
    .map((slug) => ({ slug, name: names.get(slug)?.name ?? slug, setName: names.get(slug)?.setName ?? null, views: viewsBySlug.get(slug) ?? 0, clicks: clicks.get(slug) ?? 0, gaps: names.get(slug)?.gaps ?? [] }))
    .sort((a, b) => b.views - a.views);

  // The totals report has two date ranges; GA adds a dateRange dimension, rows are [current, previous].
  const totalRows = parseRows(reports[0]);
  const cur = totalRows.find((r) => r.dims[0] === "date_range_0") ?? totalRows[0];
  const old = totalRows.find((r) => r.dims[0] === "date_range_1");
  const pages = parseRows(reports[2]);

  return {
    days,
    totals: {
      users: cur?.mets[0] ?? 0,
      sessions: cur?.mets[1] ?? 0,
      views: cur?.mets[2] ?? 0,
      avgSessionSeconds: cur?.mets[3] ?? 0,
      prevUsers: old?.mets[0] ?? 0,
      prevViews: old?.mets[2] ?? 0,
    },
    daily: parseRows(reports[1]).map((r) => ({ date: r.dims[0], users: r.mets[0], views: r.mets[1] })),
    pages: pages.slice(0, 15).map((r) => ({ path: r.dims[0], views: r.mets[0], users: r.mets[1] })),
    sources: parseRows(reports[3]).map((r) => ({ source: r.dims[0], sessions: r.mets[0] })),
    countries: parseRows(reports[4]).map((r) => ({ country: r.dims[0], users: r.mets[0] })),
    sections: groupBySection(pages),
    catalogs: compareCatalogs(periodPages),
    visitorTypes: named(reports3[0]).map((r) => ({ type: r.dims[0], users: r.mets[0] })),
    devices: named(reports3[1]).map((r) => ({ device: r.dims[0], users: r.mets[0] })),
    landingPages: named(reports3[2]).map((r) => ({ path: r.dims[0], sessions: r.mets[0] })),
    searches: {
      top: parseRows(reports2[3]).filter((r) => r.dims[0] && r.dims[0] !== "(not set)").map((r) => ({ term: r.dims[0], count: r.mets[0] })),
      noResults: parseRows(reports2[4]).filter((r) => r.dims[0] && r.dims[0] !== "(not set)").map((r) => ({ term: r.dims[0], count: r.mets[0] })),
    },
    topCards,
    ebay: {
      clicks: clicksNow,
      prevClicks: clicksPrev,
      change: pctChange(clicksNow, clicksPrev),
      cardViews: totalCardViews,
      clickRate: totalCardViews ? clicksNow / totalCardViews : null,
    },
  };
}
