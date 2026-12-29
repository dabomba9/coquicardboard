// Embeddable progress badge: "I own 84 of 378 Michael Jordan hierarchy cards". Pure helpers; the image
// itself is drawn by app/api/badge/[username]/route.tsx and the copy-paste snippets by the profile page.
import { catalogLabel } from "@/lib/catalogs";

export type CatalogProgress = { catalog: string; owned_cards: number; total_cards: number };

export type BadgeData = { catalog: string; label: string; owned: number; total: number; pct: number };

/**
 * Which catalog a badge shows: the requested one if the collector has progress in it, otherwise the one
 * they have the most of. Returns null when there's nothing to show (no catalogs, or nothing owned).
 */
export function pickBadgeCatalog(catalogs: CatalogProgress[], requested?: string | null): BadgeData | null {
  const usable = catalogs.filter((c) => c.total_cards > 0);
  const chosen =
    usable.find((c) => c.catalog === requested && c.owned_cards > 0) ??
    [...usable].filter((c) => c.owned_cards > 0).sort((a, b) => b.owned_cards - a.owned_cards || a.catalog.localeCompare(b.catalog))[0];
  if (!chosen) return null;
  const owned = Math.min(chosen.owned_cards, chosen.total_cards);
  return {
    catalog: chosen.catalog,
    label: catalogLabel(chosen.catalog),
    owned,
    total: chosen.total_cards,
    pct: Math.round((owned / chosen.total_cards) * 100),
  };
}

/** The usernames a profile URL can hold; anything else can't be a profile, so don't build a URL from it. */
export function isSafeUsername(u: string): boolean {
  return /^[A-Za-z0-9_.-]{1,40}$/.test(u);
}

export function badgeImageUrl(site: string, username: string, catalog?: string): string {
  const q = catalog ? `?c=${encodeURIComponent(catalog)}` : "";
  return `${site}/api/badge/${encodeURIComponent(username)}${q}`;
}

export type EmbedSnippets = { html: string; bbcode: string; markdown: string };

/** Copy-paste code for a forum, blog or README: the badge image, linked to the collector's profile. */
export function embedSnippets(site: string, username: string, catalog: string | undefined, label: string): EmbedSnippets {
  const profile = `${site}/u/${encodeURIComponent(username)}`;
  const img = badgeImageUrl(site, username, catalog);
  const alt = `${label} collection progress on Coqui Cardboard`;
  return {
    html: `<a href="${profile}"><img src="${img}" alt="${alt}" width="480" height="96"></a>`,
    bbcode: `[url=${profile}][img]${img}[/img][/url]`,
    markdown: `[![${alt}](${img})](${profile})`,
  };
}
