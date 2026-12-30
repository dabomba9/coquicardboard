import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserId, verifyNewsletterUnsubscribe } from "@/lib/alert-token";

// Target of the unsubscribe link in a newsletter. The signed token proves we made the link,
// so no sign-in is needed. POST is accepted too, for one-click unsubscribe in mail apps.
const page = (title: string, body: string, status = 200) =>
  new NextResponse(
    `<!doctype html><meta charset="utf-8"><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title><body style="font-family:system-ui,sans-serif;max-width:480px;margin:15vh auto;padding:0 16px;color:#1b1b1b"><h1 style="font-size:20px">${title}</h1><p>${body}</p><p><a href="/">Back to Coqui Cardboard</a></p></body>`,
    { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } }
  );

async function handle(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  const secret = process.env.ALERTS_SECRET ?? process.env.CRON_SECRET ?? "";
  if (!isUserId(u) || !verifyNewsletterUnsubscribe(u, t, secret)) {
    return page("That link didn't work", "It may be incomplete. Email privacy@coquicardboard.com and we'll remove you.", 400);
  }
  const { error } = await createAdminClient().from("email_signups").delete().eq("id", u);
  if (error) return page("Something went wrong", "Please try again, or email privacy@coquicardboard.com.", 500);
  return page("You're unsubscribed", "Your email is off our list.");
}

export const GET = handle;
export const POST = handle;
