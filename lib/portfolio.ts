import { holdingGradeKey } from "@/lib/utils";
import type { Holding } from "@/lib/types";

export type PriceHistoryRow = {
  card_id: string;
  grade_key: string;
  value_cents: number;
  recorded_on: string;
};



// Pure valuation: value the given (current) holdings at each historical date present in
// `rows`. Matches a holding's grade_key, falls back to raw. Price history is sparse and the
// dates are irregular (each card is re-priced on its own schedule), so a card with no row ON a
// given date keeps its last known price instead of counting as $0; otherwise a date that only a
// few cards were priced on would show up as a false crash in the collection's value.
export function valuePortfolioSeries(
  holdings: Holding[],
  rows: PriceHistoryRow[]
): { date: string; value: number }[] {
  if (holdings.length === 0) return [];
  // card|grade -> [date, value] sorted by date
  const byKey = new Map<string, [string, number][]>();
  const dates = new Set<string>();
  for (const r of rows) {
    const k = `${r.card_id}|${r.grade_key}`;
    (byKey.get(k) ?? byKey.set(k, []).get(k)!).push([r.recorded_on, r.value_cents]);
    dates.add(r.recorded_on);
  }
  for (const list of byKey.values()) list.sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0));
  const lastAtOrBefore = (k: string, d: string): number | undefined => {
    const list = byKey.get(k);
    if (!list) return undefined;
    let v: number | undefined;
    for (const [date, value] of list) {
      if (date > d) break;
      v = value;
    }
    return v;
  };
  return [...dates].sort().map((d) => {
    let value = 0;
    for (const h of holdings) {
      const gk = holdingGradeKey(h);
      const v = lastAtOrBefore(`${h.card_id}|${gk}`, d) ?? lastAtOrBefore(`${h.card_id}|raw`, d) ?? 0;
      value += v * Math.max(h.quantity, 1);
    }
    return { date: d, value };
  });
}

export type PortfolioChange = { since: string; from: number; to: number; delta: number; pct: number };

/**
 * How the value moved from the first point that had any value to the latest one. Null when
 * there is nothing to compare (fewer than two usable points).
 */
export function portfolioChange(series: { date: string; value: number }[]): PortfolioChange | null {
  const first = series.findIndex((p) => p.value > 0);
  if (first === -1 || first >= series.length - 1) return null;
  const a = series[first];
  const b = series[series.length - 1];
  return { since: a.date, from: a.value, to: b.value, delta: b.value - a.value, pct: (b.value - a.value) / a.value };
}

/** How many of the cards have at least one price-history row (the chart only covers those). */
export function historyCoverage(cardIds: string[], rows: { card_id: string }[]): { covered: number; total: number } {
  const have = new Set(rows.map((r) => r.card_id));
  const ids = [...new Set(cardIds)];
  return { covered: ids.filter((id) => have.has(id)).length, total: ids.length };
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "Jun 2" (same year as the rest of the chart) or "Jun 2 '25" when the chart spans years. */
export function chartDateLabel(date: string, spansYears: boolean): string {
  const [y, m, d] = date.split("-").map(Number);
  return `${MONTHS[m - 1]} ${d}${spansYears ? ` '${String(y).slice(2)}` : ""}`;
}

export function spansYears(dates: string[]): boolean {
  return new Set(dates.map((d) => d.slice(0, 4))).size > 1;
}
