// Parsing for the ⌘K card search, plus the small pure helpers its rows use.

export type ParsedSearch = {
  /** Words that must each appear in the card name (order doesn't matter). */
  terms: string[];
  /** A standalone 4-digit year in the query, e.g. "1986". */
  year: number | null;
  /** "rookie" / "rc" mean the rookie flag (or the word in the name). */
  rookie: boolean;
  insert: boolean;
  parallel: boolean;
};

const MIN_YEAR = 1900;
const MAX_YEAR = 2100;

/** Characters that would break a PostgREST filter expression or act as LIKE wildcards. */
const UNSAFE = /[,()"\\%_*]/g;

/**
 * "1986 fleer rookie" → { year: 1986, terms: ["fleer"], rookie: true }.
 * Every remaining word must match the name, so word order doesn't matter and a query no
 * longer has to be one contiguous phrase.
 */
export function parseSearch(raw: string): ParsedSearch {
  const out: ParsedSearch = { terms: [], year: null, rookie: false, insert: false, parallel: false };
  for (const t of raw.toLowerCase().replace(UNSAFE, " ").split(/\s+/)) {
    if (!t) continue;
    if (/^\d{4}$/.test(t) && out.year === null && +t >= MIN_YEAR && +t <= MAX_YEAR) { out.year = +t; continue; }
    if (t === "rookie" || t === "rc") { out.rookie = true; continue; }
    if (t === "insert" || t === "inserts") { out.insert = true; continue; }
    if (t === "parallel" || t === "parallels") { out.parallel = true; continue; }
    out.terms.push(t);
  }
  return out;
}

/** Whether a parse has anything to search for. */
export function isEmptySearch(p: ParsedSearch): boolean {
  return p.terms.length === 0 && p.year === null && !p.rookie && !p.insert && !p.parallel;
}

/** "1986 · Fleer", leaving out whatever the card's name already says. */
export function rowDetail(item: { name: string; year?: number | null; set?: string | null }): string | null {
  const name = item.name.toLowerCase();
  const parts: string[] = [];
  if (item.year != null && !name.includes(String(item.year))) parts.push(String(item.year));
  if (item.set && !name.includes(item.set.toLowerCase())) parts.push(item.set);
  return parts.length ? parts.join(" · ") : null;
}

const RECENT_MAX = 5;

/** Put `q` first in the recent list (case-insensitive de-dupe), capped at five. Too-short queries are ignored. */
export function addRecent(list: readonly string[], q: string): string[] {
  const t = q.trim().replace(/\s+/g, " ");
  if (t.length < 2) return [...list];
  return [t, ...list.filter((x) => x.toLowerCase() !== t.toLowerCase())].slice(0, RECENT_MAX);
}

export function parseRecent(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string").slice(0, RECENT_MAX) : [];
  } catch { return []; }
}
