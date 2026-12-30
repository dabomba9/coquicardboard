// The Monday traffic email for the site owner. Pure, so it can be tested without Google
// Analytics, a database or a mail provider.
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
const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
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
  const table = (rows: [string, string][]) =>
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows
      .map(([k, v]) => `<tr><td style="padding:4px 0;word-break:break-all">${esc(k)}</td><td style="padding:4px 0 4px 12px;text-align:right;white-space:nowrap">${esc(v)}</td></tr>`)
      .join("")}</table>`;
  const html = `<!doctype html><html><body style="font-family:system-ui,sans-serif;color:#1b1b1b;max-width:520px;margin:0 auto;padding:16px">
<h2 style="margin:0 0 4px">Your week on Coqui Cardboard</h2>
<p style="margin:0 0 12px;color:#666;font-size:13px">Last 7 full days, compared with the 7 before.</p>
${table(headline)}
${shown.map(([title, rows]) => `<h3 style="margin:20px 0 6px;font-size:15px">${title}</h3>${table(rows)}`).join("\n")}
<p style="margin-top:20px"><a href="${esc(link)}" style="color:#2f7d32;font-weight:600">Open the full dashboard</a></p>
</body></html>`;
  return { subject, html, text };
}
