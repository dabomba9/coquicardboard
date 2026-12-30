import { NextResponse, type NextRequest } from "next/server";
import { emailConfigured, sendEmail } from "@/lib/email";
import { emailLayout, paragraph, rowsTable } from "@/lib/email-layout";
import { getAnalyticsSummary, readGaConfig } from "@/lib/ga-report";
import { detectTraffic } from "@/lib/traffic-alert";

export const maxDuration = 60;

// Daily: email the admins if yesterday's visitors jumped or fell sharply. Like the weekly
// summary, needs CRON_SECRET, and sends nothing until Resend is set up.
export async function GET(request: NextRequest) {
  if (!process.env.CRON_SECRET || request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const cfg = readGaConfig();
  if (!cfg.ok) return NextResponse.json({ ok: false, error: "analytics not configured" });

  // Google leaves out days with no visits, so rebuild the 15 days ending yesterday by date.
  const s = await getAnalyticsSummary(cfg.config, 15, { endDaysAgo: 1 });
  const byDate = new Map(s.daily.map((d) => [d.date, d.users]));
  // GA dates are in the property's time zone (Puerto Rico).
  const day = (ago: number) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString("en-CA", { timeZone: "America/Puerto_Rico" }).replaceAll("-", "");
  const values = Array.from({ length: 15 }, (_, i) => byDate.get(day(15 - i)) ?? 0);
  const alert = detectTraffic(values.slice(0, 14), values[14]);
  if (!alert) return NextResponse.json({ ok: true, alert: null });

  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!emailConfigured()) return NextResponse.json({ ok: true, live: false, alert: alert.kind, wouldSend: admins.length });
  const subject = `Coqui Cardboard traffic ${alert.kind}: ${alert.visitors} visitors yesterday`;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://coquicardboard.com").replace(/\/$/, "");
  const text = `Yesterday had ${alert.visitors} visitors. A usual day in the two weeks before was about ${alert.usual}.\n\nSee what happened: ${site}/admin/analytics?days=7`;
  const html = emailLayout({
    title: alert.kind === "spike" ? "Traffic jumped" : "Traffic dropped",
    body: paragraph("Yesterday looked different from a usual day.") + rowsTable([["Visitors yesterday", String(alert.visitors)], ["A usual day", `about ${alert.usual}`]]),
    button: { label: "See what happened", url: `${site}/admin/analytics?days=7` },
  });
  const results = await Promise.all(admins.map((to) => sendEmail({ to, subject, text, html })));
  const failed = results.filter((r) => !r.ok).length;
  return NextResponse.json({ ok: failed === 0, live: true, alert: alert.kind, sent: results.length - failed, failed }, { status: failed ? 502 : 200 });
}
