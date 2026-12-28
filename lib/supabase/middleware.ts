import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase auth token on every request and rewrites the cookies
// onto the response. Required because Server Components cannot write cookies.
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Logged-out visitors and crawlers carry no session cookie, so there is
  // nothing to refresh — skip the auth-server round trip entirely.
  const hasSession = request.cookies.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  if (!hasSession) return response;

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // IMPORTANT: getUser() revalidates with the auth server. Do not insert logic
  // between client creation and this call.
  await supabase.auth.getUser();

  return response;
}
