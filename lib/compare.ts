// Picking 2–3 cards to compare side by side. Pure helpers; the browser keeps the list in
// localStorage and the /compare page takes the slugs from its URL.

export const MAX_COMPARE = 3;
export const COMPARE_KEY = "cc-compare";

const SLUG = /^[a-z0-9][a-z0-9_-]{0,200}$/i;

export function parseCompareList(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    return Array.isArray(v) ? cleanSlugs(v) : [];
  } catch {
    return [];
  }
}

/** Valid, de-duplicated slugs in order, at most MAX_COMPARE. */
export function cleanSlugs(input: unknown[]): string[] {
  const out: string[] = [];
  for (const s of input) {
    if (typeof s === "string" && SLUG.test(s) && !out.includes(s)) out.push(s);
    if (out.length === MAX_COMPARE) break;
  }
  return out;
}

export function parseCompareParam(param: string | string[] | undefined): string[] {
  const raw = Array.isArray(param) ? param.join(",") : (param ?? "");
  return cleanSlugs(raw.split(","));
}

/** Add or remove `slug`. `full` is true when it could not be added because the list is full. */
export function toggleCompare(list: string[], slug: string): { list: string[]; full: boolean } {
  if (list.includes(slug)) return { list: list.filter((s) => s !== slug), full: false };
  if (list.length >= MAX_COMPARE) return { list, full: true };
  return { list: [...list, slug], full: false };
}

export const compareHref = (slugs: string[]) => `/compare?cards=${slugs.map(encodeURIComponent).join(",")}`;
