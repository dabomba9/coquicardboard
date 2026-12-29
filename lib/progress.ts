// Levels, XP and trophies for a signed-in collector. Everything is derived from what they
// own (no stored state): 1 card = 1 XP, trophies are computed from the catalog + owned ids.

import { STREAK_MILESTONES } from "@/lib/daily";

export type Level = { level: number; title: string; min: number; next: number | null; into: number; span: number; pct: number };
export type Trophy = { id: string; name: string; desc: string; icon: string; done: boolean; have: number; need: number };

const LEVELS: [number, string][] = [
  [0, "Rookie"],
  [5, "Bench Warmer"],
  [15, "Role Player"],
  [40, "Sixth Man"],
  [100, "All-Star"],
  [250, "MVP"],
  [500, "Hall of Famer"],
  [1000, "Legend"],
];

export function levelFor(owned: number): Level {
  const n = Math.max(0, Math.floor(owned));
  let i = 0;
  while (i + 1 < LEVELS.length && n >= LEVELS[i + 1][0]) i++;
  const min = LEVELS[i][0];
  const next = i + 1 < LEVELS.length ? LEVELS[i + 1][0] : null;
  const span = next === null ? 0 : next - min;
  const into = n - min;
  return { level: i + 1, title: LEVELS[i][1], min, next, into, span, pct: next === null ? 1 : into / span };
}

/** Card-count milestones: [cards, id, name, icon]. */
const MILESTONES: [number, string, string, string][] = [
  [1, "first-card", "Tip-Off", "🏀"],
  [10, "ten", "Double Digits", "🔟"],
  [50, "fifty", "Half Century", "🎯"],
  [100, "hundred", "Century Club", "💯"],
  [250, "tfifty", "Quarter-K", "⭐"],
  [500, "fivehundred", "Five Hundred Strong", "🏆"],
  [1000, "thousand", "Thousand Club", "👑"],
];

export function countTrophies(owned: number): Trophy[] {
  return MILESTONES.map(([need, id, name, icon]) => ({
    id, name, icon, need,
    desc: need === 1 ? "Add your first card" : `Own ${need.toLocaleString()} cards`,
    have: Math.min(owned, need),
    done: owned >= need,
  }));
}

type Row = { id: string; year: number | null; attributes?: Record<string, unknown> | null };
const str = (r: Row, k: string): string | null => {
  const v = r.attributes?.[k];
  return typeof v === "string" && v ? v : null;
};

/** Trophies that depend on *what* you own, not how many. Server-side, over the catalog. */
export function varietyTrophies(rows: Row[], ownedIds: Set<string>): Trophy[] {
  const owned = rows.filter((r) => ownedIds.has(r.id));
  const brands = new Set<string>();
  const decades = new Set<number>();
  let insert = false, parallel = false;
  const earliest = rows.reduce<number | null>((m, r) => (r.year != null && (m === null || r.year < m) ? r.year : m), null);
  let dayOne = false;
  for (const r of owned) {
    const m = str(r, "manufacturer"); if (m) brands.add(m);
    if (r.year != null) decades.add(Math.floor(r.year / 10));
    const t = (str(r, "cardType") ?? "").toLowerCase();
    if (t.includes("insert")) insert = true;
    if (t.includes("parallel")) parallel = true;
    if (earliest !== null && r.year === earliest) dayOne = true;
  }
  // Best manufacturer completion among sets big enough to be meaningful.
  const total = new Map<string, number>(), have = new Map<string, number>();
  for (const r of rows) { const m = str(r, "manufacturer"); if (m) { total.set(m, (total.get(m) ?? 0) + 1); if (ownedIds.has(r.id)) have.set(m, (have.get(m) ?? 0) + 1); } }
  let bestPct = 0;
  for (const [m, t] of total) if (t >= 10) bestPct = Math.max(bestPct, Math.floor(((have.get(m) ?? 0) / t) * 100));

  const t = (id: string, name: string, desc: string, icon: string, have: number, need: number): Trophy => ({ id, name, desc, icon, have: Math.min(have, need), need, done: have >= need });
  return [
    t("brand-hopper", "Brand Hopper", "Own cards from 3 different manufacturers", "🏷️", brands.size, 3),
    t("era-hopper", "Time Traveler", "Own cards from 3 different decades", "⏳", decades.size, 3),
    t("insert-hunter", "Insert Hunter", "Own an insert card", "🔎", insert ? 1 : 0, 1),
    t("parallel", "Parallel Universe", "Own a parallel card", "🌈", parallel ? 1 : 0, 1),
    t("day-one", "Day One", earliest ? `Own a card from ${earliest}, the earliest year` : "Own a card from the earliest year", "🌱", dayOne ? 1 : 0, 1),
    t("half-set", "Halfway There", "Own half of a manufacturer's cards (sets of 10+)", "🧩", bestPct, 50),
  ];
}

export function allTrophies(owned: number, variety: Trophy[]): Trophy[] {
  return [...countTrophies(owned), ...variety];
}

/** Trophies earned but not yet in `seen`. `seen === null` means first visit: nothing is "new". */
export function newlyEarned(trophies: Trophy[], seen: string[] | null): Trophy[] {
  if (seen === null) return [];
  return trophies.filter((t) => t.done && !seen.includes(t.id));
}

/**
 * Visit-streak trophies. The streak lives in this browser (see lib/daily.ts), so these are
 * per-device; `best` is the longest run so far. Ids start with "streak-".
 */
export function streakTrophies(best: number): Trophy[] {
  const b = Math.max(0, Math.floor(best));
  return STREAK_MILESTONES.map((m) => ({
    id: `streak-${m.days}`,
    name: m.name,
    icon: m.icon,
    desc: `Visit ${m.days} days in a row`,
    need: m.days,
    have: Math.min(b, m.days),
    done: b >= m.days,
  }));
}
