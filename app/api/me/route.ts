import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";

// Who is signed in, for the nav bar. Public pages are served from the CDN and
// cannot read the session themselves, so the nav asks here — and only when the
// browser actually carries a session cookie.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return NextResponse.json(
    { authed: !!user, admin: isAdmin(user?.email), email: user?.email ?? null },
    { headers: { "Cache-Control": "private, no-store" } }
  );
}
