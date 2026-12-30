// The Monday traffic email for the site owner. Pure, so it can be tested without Google
// Analytics, a database or a mail provider.
import { emailLayout, rowsTable, subheading, small } from "@/lib/email-layout";
import { pctChange } from "@/lib/ga-format";

export type WeeklyStats = {
  visitors: number;
  prevVisitors: number;
  views: number;
  prevViews: number;
  ebayClicks: number;
  prevEbayClicks: number;
  newAccounts: number;
  newsletter: number;
  topPages: { path: string; views: number }[];
  sources: { source: string; sessions: number }[];
  noResultSearches: { term: string; count: number }[];
};

const n = (v: number) => v.toLocaleString("en-US");
const change = (now: number, before: number) => {
  const p = pctChange(now, before);
  return p === null ? "" : ` (${p >= 0 ? "up" : "down"} ${Math.abs(p)}%)`;
};

/** `siteUrl` has no trailing slash. */
export function buildWeeklyEmail(s: WeeklyStats, siteUrl: string): { subject: string; html: string; text: string } {
  const headline: [string, string][] = [
    ["Visitors", `${n(s.visitors)}${change(s.visitors, s.prevVisitors)}`],
    ["Page views", `${n(s.views)}${change(s.views, s.prevViews)}`],
    ["eBay clicks", `${n(s.ebayClicks)}${change(s.ebayClicks, s.prevEbayClicks)}`],
    ["New accounts", n(s.newAccounts)],
    ["Newsletter signups", n(s.newsletter)],
  ];
  const lists: [string, [string, string][]][] = [
    ["Top pages", s.topPages.slice(0, 5).map((p) => [p.path, `${n(p.views)} views`])],
    ["Where visitors came from", s.sources.slice(0, 5).map((x) => [x.source, `${n(x.sessions)} sessions`])],
    ["Searches with no results", s.noResultSearches.slice(0, 5).map((x) => [x.term, `${n(x.count)}×`])],
  ];
  const shown = lists.filter(([, rows]) => rows.length > 0);
  const link = `${siteUrl}/admin/analytics?days=7`;
  const subject = `Coqui Cardboard week: ${n(s.visitors)} visitors, ${n(s.views)} page views`;
  const text = [
    "Last 7 full days, compared with the 7 before.",
    "",
    ...headline.map(([k, v]) => `${k}: ${v}`),
    ...shown.flatMap(([title, rows]) => ["", title, ...rows.map(([k, v]) => `- ${k}: ${v}`)]),
    "",
    `Full dashboard: ${link}`,
  ].join("\n");
  const html = emailLayout({
    title: "Your week in cards",
    body: small("Last 7 full days, compared with the 7 before.") + rowsTable(headline) + shown.map(([title, rows]) => subheading(title) + rowsTable(rows)).join(""),
    button: { label: "Open the dashboard", url: link },
  });
  return { subject, html, text };
}
