import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { anonPublicPath, anonRewritePath } from "@/lib/anon-routes";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const internal = anonPublicPath(pathname);
  if (internal) {
    const url = request.nextUrl.clone();
    url.pathname = internal;
    return NextResponse.redirect(url, 308);
  }

  const hasSession = request.cookies.getAll().some((c) => /^sb-.+-auth-token/.test(c.name));
  const target = anonRewritePath(pathname, hasSession, request.nextUrl.search);
  if (target) {
    // No session to refresh and nothing personal to render: serve the CDN-cached copy.
    const url = request.nextUrl.clone();
    url.pathname = target;
    return NextResponse.rewrite(url);
  }

  return await updateSession(request);
}

export const config = {
  // Run on all routes except static assets and image optimization.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
