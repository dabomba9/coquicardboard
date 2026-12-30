import "server-only";
import { accessToken, type GaConfig } from "@/lib/ga-report";
import { parseRows, type GaReport } from "@/lib/ga-format";

// Actions people take (the events the site sends) for /admin/analytics.

const EVENTS = ["sign_up", "add_to_collection", "add_to_wantlist", "newsletter_signup", "share", "share_progress", "compare_view", "page_not_found", "poor_lcp", "poor_inp", "poor_cls"];
const BY_PAGE = ["sign_up", "page_not_found", "poor_lcp", "poor_inp", "poor_cls"];

export type Engagement = {
  events: Record<string, { count: number; people: number }>;
  cardViewers: number;
  spanishViews: number;
  byPage: { event: string; path: string; count: number }[];
};

export async function getEngagement(c: GaConfig, days: number): Promise<Engagement> {
  const token = await accessToken(c);
  const range = { startDate: `${days - 1}daysAgo`, endDate: "today" };
  const inList = (values: string[]) => ({ filter: { fieldName: "eventName", inListFilter: { values } } });
  const pathStarts = (value: string) => ({ filter: { fieldName: "pagePath", stringFilter: { matchType: "BEGINS_WITH", value } } });
  const res = await fetch(`https://analyticsdata.googleapis.com/v1beta/properties/${c.propertyId}:batchRunReports`, {
    method: "POST",
    headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
    body: JSON.stringify({
      requests: [
        { dateRanges: [range], dimensions: [{ name: "eventName" }], metrics: [{ name: "eventCount" }, { name: "activeUsers" }], dimensionFilter: inList(EVENTS) },
        { dateRanges: [range], metrics: [{ name: "activeUsers" }], dimensionFilter: pathStarts("/cards/") },
        { dateRanges: [range], metrics: [{ name: "screenPageViews" }], dimensionFilter: pathStarts("/es/") },
        { dateRanges: [range], dimensions: [{ name: "eventName" }, { name: "pagePath" }], metrics: [{ name: "eventCount" }], dimensionFilter: inList(BY_PAGE), orderBys: [{ metric: { metricName: "eventCount" }, desc: true }], limit: 60 },
      ],
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`Google Analytics error ${res.status}`);
  const { reports } = (await res.json()) as { reports: GaReport[] };
  return {
    events: Object.fromEntries(parseRows(reports[0]).map((r) => [r.dims[0], { count: r.mets[0], people: r.mets[1] }])),
    cardViewers: parseRows(reports[1])[0]?.mets[0] ?? 0,
    spanishViews: parseRows(reports[2])[0]?.mets[0] ?? 0,
    byPage: parseRows(reports[3]).map((r) => ({ event: r.dims[0], path: r.dims[1], count: r.mets[0] })),
  };
}
