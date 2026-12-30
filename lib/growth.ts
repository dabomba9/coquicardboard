// Pure helpers for the admin "signups & activation" panel (no Supabase imports; testable).
import type { SignupRow } from "@/lib/signups";

const DAY = 86_400_000;

export type Bucket = { label: string; accounts: number; newsletter: number };

export type GrowthSummary = {
  days: number;
  accounts: { total: number; inPeriod: number; prev: number; activated: number; activationRate: number | null };
  newsletter: { total: number; inPeriod: number; prev: number; bySource: { source: string; count: number }[] };
  buckets: Bucket[];
  signupSources: { source: string; count: number }[];
  /** Accounts at least a week old: how many did something after their first day, or never added anything. */
  retention: { eligible: number; cameBack: number; neverAdded: number };
};

const ts = (iso: string) => new Date(iso).getTime();

/** Count of ISO timestamps within the `days` ending at `now` (offset 0) or the `days` before that (offset 1). */
export function countIn(dates: string[], days: number, now: Date, offset: 0 | 1 = 0): number {
  const end = now.getTime() - offset * days * DAY;
  const start = end - days * DAY;
  return dates.filter((d) => ts(d) > start && ts(d) <= end).length;
}

/** Daily buckets for a 7-day range, otherwise weekly buckets, oldest first. */
export function bucketize(accountDates: string[], newsletterDates: string[], days: number, now: Date): Bucket[] {
  const size = days <= 7 ? 1 : 7;
  const n = Math.ceil(days / size);
  const out: Bucket[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const end = now.getTime() - i * size * DAY;
    const start = end - size * DAY;
    const inB = (d: string) => ts(d) > start && ts(d) <= end;
    out.push({
      label: new Date(end).toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" }),
      accounts: accountDates.filter(inB).length,
      newsletter: newsletterDates.filter(inB).length,
    });
  }
  return out;
}

/** An account is "activated" once it tracks at least one card or has a want-list entry. */
export function summarizeGrowth(
  users: SignupRow[],
  newsletter: { created_at: string; source: string }[],
  days: number,
  now: Date = new Date(),
): GrowthSummary {
  const accountDates = users.map((u) => u.createdAt);
  const newsDates = newsletter.map((n) => n.created_at);
  const cohort = users.filter((u) => now.getTime() - ts(u.createdAt) <= days * DAY);
  const activated = cohort.filter((u) => u.cardsTracked > 0 || u.wants > 0).length;
  const bySource = new Map<string, number>();
  for (const n of newsletter) if (now.getTime() - ts(n.created_at) <= days * DAY) bySource.set(n.source, (bySource.get(n.source) ?? 0) + 1);
  const sources = new Map<string, number>();
  for (const u of cohort) sources.set(u.source ?? "Not recorded", (sources.get(u.source ?? "Not recorded") ?? 0) + 1);
  const eligible = users.filter((u) => now.getTime() - ts(u.createdAt) >= 7 * DAY);
  const later = (iso: string | null | undefined, u: SignupRow) => !!iso && ts(iso) - ts(u.createdAt) > DAY;
  return {
    days,
    signupSources: [...sources.entries()].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
    retention: {
      eligible: eligible.length,
      cameBack: eligible.filter((u) => later(u.lastSignInAt, u) || later(u.lastAddedAt, u)).length,
      neverAdded: eligible.filter((u) => u.cardsTracked === 0 && u.wants === 0).length,
    },
    accounts: {
      total: users.length,
      inPeriod: cohort.length,
      prev: countIn(accountDates, days, now, 1),
      activated,
      activationRate: cohort.length ? activated / cohort.length : null,
    },
    newsletter: {
      total: newsletter.length,
      inPeriod: countIn(newsDates, days, now, 0),
      prev: countIn(newsDates, days, now, 1),
      bySource: [...bySource.entries()].map(([source, count]) => ({ source, count })).sort((a, b) => b.count - a.count),
    },
    buckets: bucketize(accountDates, newsDates, days, now),
  };
}
