// The pages behind unsubscribe links, and the "stop all emails" button on them. Each link
// stops its own kind of email; if the person also gets the other kind, the page offers a
// button that stops that too. Server only.
import { NextResponse } from "next/server";
import { newsletterUnsubscribeUrl, signUnsubscribe } from "@/lib/alert-token";
import { createAdminClient } from "@/lib/supabase/admin";
import { escapeHtml } from "@/lib/email-layout";

type Db = ReturnType<typeof createAdminClient>;

export const unsubscribeSecret = () => process.env.ALERTS_SECRET ?? process.env.CRON_SECRET ?? "";

export function unsubscribePage(title: string, body: string, opts: { status?: number; stopAllUrl?: string | null } = {}) {
  const button = opts.stopAllUrl
    ? `<p>You're still on another list of ours.</p><form method="post" action="${escapeHtml(opts.stopAllUrl)}"><button style="font:inherit;padding:10px 18px;cursor:pointer">Stop all emails from us</button></form>`
    : "";
  return new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:15vh auto;padding:0 16px;color:#1b1b1b;background:#fff"><h1 style="font-size:20px">${title}</h1><p>${body}</p>${button}<p><a href="/">Back to Coqui Cardboard</a></p></body>`,
    { status: opts.status ?? 200, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );
}

/** For someone who just stopped price alerts: the link that takes them off the update list. */
export async function updatesStopUrl(db: Db, userId: string): Promise<string | null> {
  const email = (await db.auth.admin.getUserById(userId)).data.user?.email?.toLowerCase();
  if (!email) return null;
  const { data } = await db.from("email_signups").select("id").eq("email", email).maybeSingle();
  // A path, not a full address, so the button stays on whichever site served the page.
  return data ? newsletterUnsubscribeUrl("", data.id, unsubscribeSecret()) : null;
}

/** For someone leaving the update list: the link that stops their price alerts, if they're on. */
export async function alertsStopUrl(db: Db, email: string): Promise<string | null> {
  for (let page = 1; page <= 50; page++) {
    const users = (await db.auth.admin.listUsers({ page, perPage: 1000 })).data?.users ?? [];
    const user = users.find((u) => u.email?.toLowerCase() === email);
    if (user) {
      const { data } = await db.from("alert_settings").select("enabled").eq("user_id", user.id).maybeSingle();
      return data?.enabled ? `/api/alerts/unsubscribe?u=${user.id}&t=${signUnsubscribe(user.id, unsubscribeSecret())}` : null;
    }
    if (users.length < 1000) break;
  }
  return null;
}
