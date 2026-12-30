// Which cards the nightly price job looks at. Pure, so the order can be tested.

/** The hierarchies, plus the two smaller vaults. The Jordan and Kobe vaults are not updated. */
export const PRICED_CATALOGS = ["mj-hierarchy", "mj-numbered", "kobe-hierarchy", "mamba-hierarchy", "brady-hierarchy", "clemente-vault", "killebrew-vault"];

/** Every card is looked at once in this many days. */
export const CYCLE_DAYS = 7;

/** Never-checked cards first, then the ones checked longest ago. */
export function nextToPrice<T extends { card_prices: { as_of: string }[] | null }>(cards: T[], count = Math.ceil(cards.length / CYCLE_DAYS)): T[] {
  const lastChecked = (c: T) => Math.max(0, ...(c.card_prices ?? []).map((p) => Date.parse(p.as_of)));
  return [...cards].sort((a, b) => lastChecked(a) - lastChecked(b)).slice(0, count);
}
