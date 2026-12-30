import "server-only";
import { createSign } from "node:crypto";
import { groupBySection, parseRows, type GaReport } from "@/lib/ga-format";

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
};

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

async function accessToken(c: GaConfig): Promise<string> {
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

export async function getAnalyticsSummary(c: GaConfig, days: number): Promise<AnalyticsSummary> {
  const token = await accessToken(c);
  const range = { startDate: `${days}daysAgo`, endDate: "today" };
  const prev = { startDate: `${days * 2}daysAgo`, endDate: `${days + 1}daysAgo` };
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
  };
}
