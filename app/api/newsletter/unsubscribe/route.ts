import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserId, verifyNewsletterUnsubscribe } from "@/lib/alert-token";
import { alertsStopUrl, unsubscribePage as page, unsubscribeSecret } from "@/lib/unsubscribe";

// Target of the unsubscribe link in a newsletter. The signed token proves we made the link,
// so no sign-in is needed. POST is accepted too, for one-click unsubscribe in mail apps.
async function handle(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  if (!isUserId(u) || !verifyNewsletterUnsubscribe(u, t, unsubscribeSecret())) {
    return page("That link didn't work", "It may be incomplete. Email privacy@coquicardboard.com and we'll remove you.", { status: 400 });
  }
  const db = createAdminClient();
  const { data, error } = await db.from("email_signups").delete().eq("id", u).select("email").maybeSingle();
  if (error) return page("Something went wrong", "Please try again, or email privacy@coquicardboard.com.", { status: 500 });
  return page("You're unsubscribed", "Your email is off our update list.", { stopAllUrl: data ? await alertsStopUrl(db, data.email) : null });
}

export const GET = handle;
export const POST = handle;
