// Pure helpers for the card detail page — summarize a grade's price history.
import type { PriceSeries } from "@/lib/queries";

export type PriceStats = {
  high: number; // cents, all-time high
  low: number; // cents, all-time low
  changePct: number | null; // latest vs first point, null if <2 points
  points: number;
};

/**
 * Summarize the price history for a single grade: all-time high/low and the
 * percentage change from the first to the latest recorded point. Returns null
 * when there isn't enough history to be meaningful (<2 points).
 */
export function priceStats(series: PriceSeries[], gradeKey: string): PriceStats | null {
  const grade = series.find((s) => s.grade_key === gradeKey) ?? series[0];
  if (!grade) return null;
  const values = grade.points.map((p) => p.value).filter((v) => v != null);
  if (values.length < 2) return null;
  const high = Math.max(...values);
  const low = Math.min(...values);
  const first = values[0];
  const last = values[values.length - 1];
  const changePct = first > 0 ? Math.round(((last - first) / first) * 100) : null;
  return { high, low, changePct, points: values.length };
}

export type RecentChange = {
  pct: number; // rounded, signed
  days: number; // span actually measured (≤ the window asked for)
  fromDate: string;
  toDate: string;
};

const DAY_MS = 86_400_000;
const dayNumber = (d: string) => Math.floor(Date.parse(d.length === 10 ? `${d}T00:00:00Z` : d) / DAY_MS);

/**
 * Change in a grade's price over the last `windowDays`, measured from the latest
 * point back to the newest point that is at least `windowDays` older — or, when the
 * history is shorter, to the oldest point (reporting the shorter span honestly).
 * Null when the measured span is under `minDays` or the start price is unusable.
 */
export function recentChange(series: PriceSeries[], gradeKey: string, windowDays = 90, minDays = 14): RecentChange | null {
  const grade = series.find((s) => s.grade_key === gradeKey) ?? series[0];
  const pts = (grade?.points ?? [])
    .filter((p) => p.value != null && Number.isFinite(dayNumber(p.date)))
    .slice()
    .sort((a, b) => dayNumber(a.date) - dayNumber(b.date));
  if (pts.length < 2) return null;
  const last = pts[pts.length - 1];
  const cutoff = dayNumber(last.date) - windowDays;
  const from = [...pts].reverse().find((p) => dayNumber(p.date) <= cutoff) ?? pts[0];
  const days = dayNumber(last.date) - dayNumber(from.date);
  if (days < minDays || from.value <= 0) return null;
  return { pct: Math.round(((last.value - from.value) / from.value) * 100), days, fromDate: from.date, toDate: last.date };
}

/** "today", "yesterday", "5 days ago", "3 weeks ago", "2 months ago"; null if unparseable. */
export function ageLabel(asOf: string | null | undefined, now: number = Date.now()): { text: string; stale: boolean } | null {
  if (!asOf) return null;
  const then = Date.parse(asOf.length === 10 ? `${asOf}T00:00:00Z` : asOf);
  if (!Number.isFinite(then)) return null;
  const days = Math.max(0, Math.floor((now - then) / DAY_MS));
  const text =
    days === 0 ? "today" : days === 1 ? "yesterday" : days < 14 ? `${days} days ago` : days < 60 ? `${Math.floor(days / 7)} weeks ago` : `${Math.floor(days / 30)} months ago`;
  return { text, stale: days > 14 };
}
