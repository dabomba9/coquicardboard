import { NextResponse, type NextRequest } from "next/server";
import { SOURCE_COOKIE, WELCOME_COOKIE, parseFirstTouch } from "@/lib/attribution";
import { FEEDBACK_COOKIE } from "@/lib/feedback";
import { claimFeedback } from "@/lib/feedback-store";
import { createClient } from "@/lib/supabase/server";

// Exchanges the magic-link / OAuth code for a session, then redirects.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const wanted = searchParams.get("next");
  // Only a path on this site: "@other.com" or "//other.com" would send people elsewhere.
  const next = wanted?.startsWith("/") && !wanted.startsWith("//") ? wanted : "/collection";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const user = data.user;
      // A comment written before signing in is sent now, and they land back on the feedback page.
      const pending = request.cookies.get(FEEDBACK_COOKIE)?.value;
      const sent = !!(pending && user && (await claimFeedback(pending, user)));
      const res = NextResponse.redirect(`${origin}${sent ? "/feedback?sent=1" : next}`);
      if (pending) res.cookies.delete(FEEDBACK_COOKIE);
      // First sign-in of a new account: note where they came from and let the page report the signup.
      if (user && !user.user_metadata?.signup_recorded && Date.now() - new Date(user.created_at).getTime() < 86_400_000) {
        const touch = parseFirstTouch(request.cookies.get(SOURCE_COOKIE)?.value);
        await supabase.auth.updateUser({ data: { signup_recorded: true, ...(touch ? { signup_source: touch } : {}) } });
        res.cookies.set(WELCOME_COOKIE, user.app_metadata?.provider ?? "email", { path: "/", maxAge: 300, sameSite: "lax" });
      }
      return res;
    }
  }
  return NextResponse.redirect(`${origin}/login?error=auth`);
}
