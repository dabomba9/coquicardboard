// Spanish editions of the guides and the small amount of site copy that goes with them.
import { GUIDES, type Guide } from "@/data/guides";
import { GUIDES_ES } from "@/data/guides-es";

export const SITE_LOCALES = ["en", "es"] as const;
export type Locale = (typeof SITE_LOCALES)[number];

/** A guide with its Spanish words swapped in; dates, slug and card list stay the English guide's. */
export type LocalizedGuide = Guide & { cardHeading?: string };

export function hasSpanishGuide(slug: string): boolean {
  return slug in GUIDES_ES && GUIDES.some((g) => g.slug === slug);
}

export function getGuideEs(slug: string): LocalizedGuide | undefined {
  const en = GUIDES.find((g) => g.slug === slug);
  const es = GUIDES_ES[slug];
  if (!en || !es) return undefined;
  return {
    ...en,
    title: es.title,
    excerpt: es.excerpt,
    body: es.body,
    cardList: en.cardList ? { ...en.cardList, heading: es.cardHeading ?? en.cardList.heading } : undefined,
  };
}

/** Guides that have a Spanish edition, in the English list's order. */
export function spanishGuides(): LocalizedGuide[] {
  return GUIDES.filter((g) => hasSpanishGuide(g.slug)).map((g) => getGuideEs(g.slug)!);
}

/** Numbers as written in a text, with thousands separators removed ("3,000" and "3.000" → "3000"). */
export function numberTokens(texts: string[]): string[] {
  return texts
    .join(" ")
    .replace(/(?<=\d)[,.](?=\d{3}(?!\d))/g, "")
    .match(/\d+/g)
    ?.sort() ?? [];
}
