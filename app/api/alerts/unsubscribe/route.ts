import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserId, verifyUnsubscribe } from "@/lib/alert-token";

// Target of the link at the bottom of every alert email. The signed token proves the link came
// from us for that user, so no sign-in is needed. POST is accepted too, for mail clients that do
// one-click unsubscribe.
const page = (title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:15vh auto;padding:0 16px;color:#1b1b1b"><h1 style="font-size:20px">${title}</h1><p>${body}</p><p><a href="/">Back to Coqui Cardboard</a></p></body>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );

async function handle(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  const secret = process.env.ALERTS_SECRET ?? process.env.CRON_SECRET ?? "";
  if (!isUserId(u) || !verifyUnsubscribe(u, t, secret)) {
    return page("That link didn't work", "It may be incomplete. You can also turn the emails off in Settings.", 400);
  }
  const { error } = await createAdminClient().from("alert_settings").update({ enabled: false, updated_at: new Date().toISOString() }).eq("user_id", u);
  if (error) return page("Something went wrong", "Please try again, or turn the emails off in Settings.", 500);
  return page("You're unsubscribed", "We won't send want-list price emails any more. You can turn them back on in Settings.");
}

export const GET = handle;
export const POST = handle;
