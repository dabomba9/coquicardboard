import type { NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isUserId, verifyUnsubscribe } from "@/lib/alert-token";
import { unsubscribePage as page, unsubscribeSecret, updatesStopUrl } from "@/lib/unsubscribe";

// Target of the link at the bottom of every alert email. The signed token proves the link came
// from us for that user, so no sign-in is needed. POST is accepted too, for mail clients that do
// one-click unsubscribe.
async function handle(request: NextRequest) {
  const u = request.nextUrl.searchParams.get("u");
  const t = request.nextUrl.searchParams.get("t");
  if (!isUserId(u) || !verifyUnsubscribe(u, t, unsubscribeSecret())) {
    return page("That link didn't work", "It may be incomplete. You can also turn the emails off in Settings.", { status: 400 });
  }
  const db = createAdminClient();
  const { error } = await db.from("alert_settings").update({ enabled: false, updated_at: new Date().toISOString() }).eq("user_id", u);
  if (error) return page("Something went wrong", "Please try again, or turn the emails off in Settings.", { status: 500 });
  return page("You're unsubscribed", "We won't send want-list price emails any more. You can turn them back on in Settings.", { stopAllUrl: await updatesStopUrl(db, u) });
}

export const GET = handle;
export const POST = handle;
