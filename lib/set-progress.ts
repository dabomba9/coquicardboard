// "How close am I to finishing this set?" for the checklist pages. Pure, so it can be tested.

export type ProgressCard = { id: string; card_number?: string | null };

export type SetProgress = {
  owned: number;
  total: number;
  missing: number;
  /** 0..1 */
  pct: number;
  complete: boolean;
};

export function setProgress(cards: ProgressCard[], ownedIds: ReadonlySet<string>): SetProgress {
  const total = cards.length;
  const owned = cards.reduce((n, c) => n + (ownedIds.has(c.id) ? 1 : 0), 0);
  return { owned, total, missing: total - owned, pct: total ? owned / total : 0, complete: total > 0 && owned === total };
}

/**
 * The cards you'd add next: missing cards with a known price first, cheapest first (the quickest
 * way to close the gap), then unpriced ones in checklist order. `prices` maps card id → price (any one unit).
 */
export function nextMissing<T extends ProgressCard>(
  cards: T[],
  ownedIds: ReadonlySet<string>,
  prices: ReadonlyMap<string, number>,
  limit = 3
): T[] {
  const missing = cards.map((c, i) => ({ c, i })).filter(({ c }) => !ownedIds.has(c.id));
  missing.sort((a, b) => {
    const pa = prices.get(a.c.id);
    const pb = prices.get(b.c.id);
    if (pa != null && pb != null) return pa - pb || a.i - b.i;
    if (pa != null) return -1;
    if (pb != null) return 1;
    return a.i - b.i;
  });
  return missing.slice(0, limit).map(({ c }) => c);
}

/** Headline copy: "You're 14 away from finishing this set." */
export function awayLabel(p: SetProgress): string {
  if (p.total === 0) return "";
  if (p.complete) return "Set complete!";
  if (p.owned === 0) return `${p.total} cards to collect`;
  return p.missing === 1 ? "1 card away from finishing this set" : `${p.missing} away from finishing this set`;
}
