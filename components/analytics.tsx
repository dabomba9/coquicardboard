import Script from "next/script";

// Google Analytics (GA4). Uses NEXT_PUBLIC_GA_ID if set, otherwise defaults to the
// project's Measurement ID — but only in production builds, so it stays OFF in local
// dev and never pollutes analytics with dev traffic. Disclosed in the Privacy Policy.
const DEFAULT_GA_ID = "G-BCE0D60Z4M";
/** localStorage flag set from /admin/analytics so the owner's own visits aren't counted. */
export const IGNORE_KEY = "cc-no-analytics";

/** Fire a GA4 custom event from any client component. No-ops when GA isn't loaded. */
export function trackEvent(name: string, params?: Record<string, string | number | boolean>) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const gtag = typeof window !== "undefined" && (window as any).gtag;
  if (typeof gtag === "function") gtag("event", name, params);
}

let lastSearch = "";
/**
 * Record a settled search. Callers debounce (the user has stopped typing); this drops
 * very short terms and repeats of the previous term, and sends `search_no_results` too
 * when a result count of 0 is known, so the admin page can list what people couldn't find.
 */
export function trackSearch(term: string, source: "vault" | "palette", results?: number) {
  const t = term.trim().toLowerCase();
  if (t.length < 3 || t === lastSearch) return;
  lastSearch = t;
  trackEvent("search", { search_term: t, source });
  if (results === 0) trackEvent("search_no_results", { search_term: t, source });
}

export function Analytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_ID || (process.env.NODE_ENV === "production" ? DEFAULT_GA_ID : "");
  if (!gaId) return null;

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <Script id="ga4-init" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          try{if(localStorage.getItem('${IGNORE_KEY}')==='1')window['ga-disable-${gaId}']=true}catch(e){}
          gtag('js', new Date());
          gtag('config', '${gaId}');
        `}
      </Script>
    </>
  );
}
