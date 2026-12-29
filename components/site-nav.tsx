"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { NavBar } from "@/components/nav-bar";

type Me = { authed: boolean; admin: boolean; email: string | null };
const ANON: Me = { authed: false, admin: false, email: null };
const CACHE_KEY = "cc-me";

// Public pages are cached at the CDN, so the session cannot be read while
// rendering them. Visitors without a session cookie (most of them, and every
// crawler) never make a request; signed-in users fetch /api/me once per tab.
export function SiteNav() {
  const [me, setMe] = useState<Me>(ANON);
  const pathname = usePathname(); // re-check after sign-in/out, which navigate client-side

  useEffect(() => {
    const hasSession = document.cookie.split("; ").some((c) => /^sb-.+-auth-token/.test(c));
    let live = true;
    if (!hasSession) {
      sessionStorage.removeItem(CACHE_KEY);
      document.documentElement.removeAttribute("data-session");
      // After sign-out the nav must drop back to the logged-out state.
      queueMicrotask(() => { if (live) setMe((m) => (m.authed ? ANON : m)); });
      return () => { live = false; };
    }
    try {
      const cached = sessionStorage.getItem(CACHE_KEY);
      if (cached) queueMicrotask(() => { if (live) setMe(JSON.parse(cached) as Me); });
    } catch {}
    fetch("/api/me", { cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<Me>) : ANON))
      .then((next) => {
        if (!live) return;
        // A stale/expired cookie is not a session: bring the Sign in button back.
        if (!next.authed) document.documentElement.removeAttribute("data-session");
        setMe(next);
        sessionStorage.setItem(CACHE_KEY, JSON.stringify(next));
      })
      .catch(() => { document.documentElement.removeAttribute("data-session"); });
    return () => { live = false; };
  }, [pathname]);

  return <NavBar authed={me.authed} admin={me.admin} email={me.email} />;
}
