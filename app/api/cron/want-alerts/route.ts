import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { emailConfigured, sendEmail } from "@/lib/email";
import { buildAlertEmail, dueAlerts, type LogRow, type WantRow } from "@/lib/want-alerts";
import { signUnsubscribe } from "@/lib/alert-token";

export const maxDuration = 60;

// Daily, after the price refresh: email each opted-in user a digest of want-list cards that are
// at or under their target price. Secured by CRON_SECRET like the other crons. Without the email
// settings (RESEND_API_KEY, ALERTS_FROM) or the opt-in table it does nothing harmful: it reports
// what it would have sent and writes nothing.
const MAX_USERS = Number(process.env.ALERTS_MAX_USERS ?? 200);

export async function GET(request: NextRequest) {
  if (process.env.CRON_SECRET) {
    if (request.headers.get("authorization") !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json({ error: "unauthorized" }, { status: 401 });
    }
  }
  const secret = process.env.ALERTS_SECRET ?? process.env.CRON_SECRET ?? "";
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://coquicardboard.com").replace(/\/$/, "");
  const live = emailConfigured() && !!secret;

  const admin = createAdminClient();
  const { data: opted, error } = await admin.from("alert_settings").select("user_id").eq("enabled", true).limit(MAX_USERS);
  if (error) return NextResponse.json({ ok: false, error: "alert tables unavailable" });
  const users = ((opted as { user_id: string }[]) ?? []).map((o) => o.user_id);

  let sent = 0, wouldSend = 0, failed = 0, skipped = 0;
  const now = new Date();
  for (const userId of users) {
    try {
      const { data: wantRows } = await admin
        .from("want_list")
        .select("card_id, max_price_cents, cards(name, slug)")
        .eq("user_id", userId)
        .not("max_price_cents", "is", null);
      type W = { card_id: string; max_price_cents: number; cards: { name: string; slug: string } | { name: string; slug: string }[] | null };
      const wants: WantRow[] = [];
      for (const r of (wantRows as unknown as W[]) ?? []) {
        const c = Array.isArray(r.cards) ? r.cards[0] : r.cards;
        if (c) wants.push({ card_id: r.card_id, name: c.name, slug: c.slug, max_price_cents: r.max_price_cents });
      }
      if (wants.length === 0) { skipped++; continue; }

      const ids = wants.map((w) => w.card_id);
      const [{ data: priceRows }, { data: logRows }] = await Promise.all([
        admin.from("card_prices").select("card_id, median_cents").in("card_id", ids).eq("grade_key", "raw").like("source", "ebay%").not("median_cents", "is", null),
        admin.from("alert_log").select("card_id, price_cents, sent_at").eq("user_id", userId).in("card_id", ids),
      ]);
      const prices = new Map(((priceRows as { card_id: string; median_cents: number }[]) ?? []).map((p) => [p.card_id, p.median_cents]));
      const due = dueAlerts(wants, prices, (logRows as LogRow[]) ?? [], now);
      if (due.length === 0) { skipped++; continue; }

      if (!live) { wouldSend++; continue; }
      const { data: u } = await admin.auth.admin.getUserById(userId);
      const to = u?.user?.email;
      if (!to) { skipped++; continue; }
      const unsubscribeUrl = `${site}/api/alerts/unsubscribe?u=${userId}&t=${signUnsubscribe(userId, secret)}`;
      const email = buildAlertEmail(due, site, unsubscribeUrl);
      const res = await sendEmail({ to, ...email, unsubscribeUrl });
      if (!res.ok) { failed++; continue; }
      sent++;
      // Remember what we told them, so tomorrow's run stays quiet unless the price drops again.
      await admin.from("alert_log").upsert(due.map((d) => ({ user_id: userId, card_id: d.card_id, price_cents: d.current, sent_at: now.toISOString() })));
    } catch {
      failed++;
    }
  }
  return NextResponse.json({ ok: true, live, users: users.length, sent, wouldSend, skipped, failed });
}
