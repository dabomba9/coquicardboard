// Many catalog variants (parallels, serial-numbered copies) share one scan, so a "more from
// this set" strip can show the same picture six times. Keep the first card per picture.
// Cards without an image are all kept: they render as distinct text tiles.

export function dedupeByImage<T extends { image_url?: string | null }>(cards: T[], alreadyShown: Iterable<string | null | undefined> = []): T[] {
  const seen = new Set<string>();
  for (const u of alreadyShown) if (u) seen.add(u);
  const out: T[] = [];
  for (const c of cards) {
    const u = c.image_url;
    if (u) {
      if (seen.has(u)) continue;
      seen.add(u);
    }
    out.push(c);
  }
  return out;
}
