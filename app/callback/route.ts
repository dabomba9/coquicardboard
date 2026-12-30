import { NextResponse, type NextRequest } from "next/server";
import { SOURCE_COOKIE, WELCOME_COOKIE, parseFirstTouch } from "@/lib/attribution";
import { createClient } from "@/lib/supabase/server";

// Exchanges the magic-link / OAuth code for a session, then redirects.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") ?? "/collection";

  if (code) {
    const supabase = await createClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const res = NextResponse.redirect(`${origin}${next}`);
      // First sign-in of a new account: note where they came from and let the page report the signup.
      const user = data.user;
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
