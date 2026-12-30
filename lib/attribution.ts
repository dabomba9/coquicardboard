// Pure: where a visitor first came from. Saved in a first-party cookie on the first visit and
// copied onto the account if they sign up.

export type FirstTouch = { source: string; medium: string; campaign?: string; landing: string };

export const SOURCE_COOKIE = "cc_src";
export const WELCOME_COOKIE = "cc_welcome";

const clip = (v: unknown, max = 80) => (typeof v === "string" ? v.replace(/[^\w .\-/:]/g, "").slice(0, max) : "");

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|yandex|ecosia|brave)\./;
const SOCIAL = /(^|\.)(facebook|instagram|twitter|x|t|reddit|youtube|tiktok|threads|linkedin)\.(com|co|net)$/;
const AI = /(^|\.)(chatgpt|chat\.openai|perplexity|claude|gemini\.google)\.(com|ai)$/;

export function firstTouch(pageUrl: string, referrer: string): FirstTouch {
  const url = new URL(pageUrl);
  const landing = clip(url.pathname, 120) || "/";
  const tagged = clip(url.searchParams.get("utm_source"));
  if (tagged) {
    return { source: tagged, medium: clip(url.searchParams.get("utm_medium")) || "link", campaign: clip(url.searchParams.get("utm_campaign")) || undefined, landing };
  }
  let host = "";
  try { host = new URL(referrer).hostname.replace(/^www\./, ""); } catch { /* no referrer */ }
  if (!host || host === url.hostname.replace(/^www\./, "")) return { source: "direct", medium: "none", landing };
  const medium = AI.test(host) ? "ai" : SEARCH.test(host) ? "search" : SOCIAL.test(host) ? "social" : "referral";
  return { source: clip(host), medium, landing };
}

/** Reads a saved value (cookie text or account metadata). The visitor controls it, so it's cleaned. */
export function parseFirstTouch(value: unknown): FirstTouch | null {
  let v = value;
  if (typeof v === "string") {
    try { v = JSON.parse(decodeURIComponent(v)); } catch { return null; }
  }
  if (!v || typeof v !== "object") return null;
  const o = v as Record<string, unknown>;
  const source = clip(o.source);
  if (!source) return null;
  return { source, medium: clip(o.medium) || "none", campaign: clip(o.campaign) || undefined, landing: clip(o.landing, 120) || "/" };
}

export const sourceLabel = (t: FirstTouch) => (t.source === "direct" ? "Direct" : `${t.source} / ${t.medium}`);
