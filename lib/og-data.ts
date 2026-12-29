// Pure helpers for the generated share images (profile and compare previews).

/** Satori (next/og) can draw JPEG, PNG and GIF, but not WebP. */
export function isOgImageType(contentType: string | null | undefined): boolean {
  return /^image\/(jpe?g|png|gif)\b/i.test(contentType ?? "");
}

export function truncate(s: string, max: number): string {
  const t = s.trim();
  return t.length <= max ? t : `${t.slice(0, Math.max(1, max - 1)).trimEnd()}…`;
}

type ShowcaseHolding = { card_id: string; tier_id: number | null };

/**
 * Which owned cards to picture on a profile preview: rarest tier first (tier 1 is the top,
 * vault cards without a tier come last), one per card, only cards that have an image.
 */
export function pickShowcase<H extends ShowcaseHolding>(holdings: H[], imageById: ReadonlyMap<string, string>, n = 4): { holding: H; image: string }[] {
  const seen = new Set<string>();
  return holdings
    .map((h, i) => ({ h, i }))
    .sort((a, b) => (a.h.tier_id ?? 99) - (b.h.tier_id ?? 99) || a.i - b.i)
    .filter(({ h }) => {
      if (seen.has(h.card_id) || !imageById.has(h.card_id)) return false;
      seen.add(h.card_id);
      return true;
    })
    .slice(0, n)
    .map(({ h }) => ({ holding: h, image: imageById.get(h.card_id)! }));
}

/** "Lv 3 · Role Player · 18 cards" */
export function profileSubtitle(levelNumber: number, levelTitle: string, cards: number): string {
  return `Lv ${levelNumber} · ${levelTitle} · ${cards.toLocaleString("en-US")} card${cards === 1 ? "" : "s"}`;
}
