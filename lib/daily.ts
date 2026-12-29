// Card of the day + visit streak. Everything here is pure so it can be tested; the
// streak itself lives in the visitor's browser (no account, no database).

/** "YYYY-MM-DD" from a Date's UTC fields (the server's day, same for every visitor). */
export function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10);
}

/** "YYYY-MM-DD" in the visitor's local time zone (streaks follow their own calendar). */
export function localDateKey(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** The same item for everyone on a given date, and different from day to day. */
export function pickDaily<T>(items: readonly T[], dateKey: string): T | null {
  if (items.length === 0) return null;
  return items[hash(dateKey) % items.length];
}

export type Streak = { last: string; count: number; best: number };

function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86_400_000);
}

/** Record a visit on `today`: same day → unchanged, next day → +1, a gap → back to 1. */
export function recordVisit(prev: Streak | null, today: string): Streak {
  if (!prev) return { last: today, count: 1, best: 1 };
  const gap = dayNumber(today) - dayNumber(prev.last);
  if (gap <= 0) return prev; // same day (or a clock set back): leave it alone
  const count = gap === 1 ? prev.count + 1 : 1;
  return { last: today, count, best: Math.max(prev.best, count) };
}

export function parseStreak(raw: string | null): Streak | null {
  if (!raw) return null;
  try {
    const v = JSON.parse(raw) as Partial<Streak>;
    if (typeof v.last === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.last) && Number.isInteger(v.count) && Number.isInteger(v.best) && v.count! > 0) {
      return { last: v.last, count: v.count!, best: Math.max(v.best!, v.count!) };
    }
  } catch {}
  return null;
}

/** Streak lengths that earn a badge. */
export const STREAK_MILESTONES: { days: number; name: string; icon: string }[] = [
  { days: 3, name: "Hat Trick", icon: "🎩" },
  { days: 7, name: "Full Week", icon: "📅" },
  { days: 30, name: "Iron Man", icon: "🏅" },
  { days: 100, name: "Century Club", icon: "💯" },
];

/** The milestone reached exactly by this streak length, if any (so each is announced once). */
export function milestoneAt(count: number) {
  return STREAK_MILESTONES.find((m) => m.days === count) ?? null;
}
