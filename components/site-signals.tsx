"use client";

import { useEffect } from "react";
import { useReportWebVitals } from "next/web-vitals";
import { trackEvent } from "@/components/analytics";
import { SOURCE_COOKIE, WELCOME_COOKIE, firstTouch } from "@/lib/attribution";

type Params = Record<string, string | number | boolean>;

/** Google's script loads after the page does, so wait briefly for it before sending. */
function trackWhenReady(name: string, params?: Params, tries = 20) {
  if (typeof (window as { gtag?: unknown }).gtag === "function") trackEvent(name, params);
  else if (tries > 0) setTimeout(() => trackWhenReady(name, params, tries - 1), 500);
}

const cookie = (name: string) => document.cookie.split("; ").find((c) => c.startsWith(`${name}=`))?.slice(name.length + 1);

/** Fires one event when the page it's on is shown. */
export function TrackOnMount({ name, params }: { name: string; params?: Params }) {
  const key = JSON.stringify(params ?? {});
  useEffect(() => { trackWhenReady(name, JSON.parse(key) as Params); }, [name, key]);
  return null;
}

const reportVital = (m: { name: string; rating?: string }) => {
  // Only the three Core Web Vitals, and only when a visit was slow.
  if (m.rating === "poor" && ["LCP", "INP", "CLS"].includes(m.name)) trackWhenReady(`poor_${m.name.toLowerCase()}`);
};

/** Mounted once in the root layout. */
export function SiteSignals() {
  useReportWebVitals(reportVital);
  useEffect(() => {
    if (!cookie(SOURCE_COOKIE)) {
      const value = encodeURIComponent(JSON.stringify(firstTouch(location.href, document.referrer)));
      document.cookie = `${SOURCE_COOKIE}=${value}; path=/; max-age=${60 * 60 * 24 * 90}; samesite=lax`;
    }
    const welcome = cookie(WELCOME_COOKIE);
    if (welcome) {
      document.cookie = `${WELCOME_COOKIE}=; path=/; max-age=0`;
      trackWhenReady("sign_up", { method: decodeURIComponent(welcome) });
    }
  }, []);
  return null;
}
