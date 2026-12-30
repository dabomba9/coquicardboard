import { NextResponse, type NextRequest } from "next/server";
import { emailConfigured, sendEmail } from "@/lib/email";
import { getGrowth } from "@/lib/admin-growth";
import { getAnalyticsSummary, readGaConfig } from "@/lib/ga-report";
import { buildWeeklyEmail } from "@/lib/weekly-summary";

export const maxDuration = 60;

// Mondays: email the admins (ADMIN_EMAILS) last week's numbers. Unlike the other crons this one
// refuses to run without CRON_SECRET, because ?preview=1 shows the site's traffic. Without the
// email settings (RESEND_API_KEY, ALERTS_FROM) it reports a dry run and sends nothing.
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const cfg = readGaConfig();
  if (!cfg.ok) return NextResponse.json({ ok: false, error: "analytics not configured" });
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://coquicardboard.com").replace(/\/$/, "");

  let email;
  try {
    const [s, g] = await Promise.all([getAnalyticsSummary(cfg.config, 7, { endDaysAgo: 1 }), getGrowth(7)]);
    email = buildWeeklyEmail(
      {
        visitors: s.totals.users,
        prevVisitors: s.totals.prevUsers,
        views: s.totals.views,
        prevViews: s.totals.prevViews,
        ebayClicks: s.ebay.clicks,
        prevEbayClicks: s.ebay.prevClicks,
        newAccounts: g.accounts.inPeriod,
        newsletter: g.newsletter.inPeriod,
        topPages: s.pages,
        sources: s.sources,
        noResultSearches: s.searches.noResults,
      },
      site
    );
  } catch (e) {
    return NextResponse.json({ ok: false, error: e instanceof Error ? e.message : "report failed" }, { status: 502 });
  }

  if (request.nextUrl.searchParams.get("preview")) {
    return new NextResponse(email.html, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } });
  }

  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!emailConfigured()) return NextResponse.json({ ok: true, live: false, wouldSend: admins.length });
  const results = await Promise.all(admins.map((to) => sendEmail({ to, ...email })));
  const failed = results.filter((r) => !r.ok).length;
  return NextResponse.json({ ok: failed === 0, live: true, sent: results.length - failed, failed }, { status: failed ? 502 : 200 });
}
