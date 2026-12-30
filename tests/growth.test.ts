import { describe, it, expect } from "vitest";
import { bucketize, countIn, summarizeGrowth } from "@/lib/growth";
import type { SignupRow } from "@/lib/signups";

const now = new Date("2026-12-29T12:00:00Z");
const ago = (d: number) => new Date(now.getTime() - d * 86_400_000).toISOString();
const user = (d: number, cards = 0, wants = 0): SignupRow => ({
  id: String(d), email: null, createdAt: ago(d), lastSignInAt: null, confirmed: true,
  username: null, displayName: null, isPublic: false, cardsTracked: cards, wants,
});

describe("growth", () => {
  it("counts this period and the one before", () => {
    const dates = [ago(1), ago(5), ago(10), ago(20)];
    expect(countIn(dates, 7, now, 0)).toBe(2);
    expect(countIn(dates, 7, now, 1)).toBe(1);
  });
  it("buckets weekly for 28 days and daily for 7", () => {
    expect(bucketize([ago(1)], [], 28, now)).toHaveLength(4);
    expect(bucketize([ago(1)], [ago(2)], 7, now)).toHaveLength(7);
    const w = bucketize([ago(1), ago(2), ago(10)], [ago(3)], 28, now);
    expect(w.at(-1)).toMatchObject({ accounts: 2, newsletter: 1 });
  });
  it("computes activation for accounts in the period only", () => {
    const g = summarizeGrowth([user(2, 3), user(4), user(6, 0, 1), user(60, 5)], [{ created_at: ago(1), source: "footer" }, { created_at: ago(40), source: "footer" }], 28, now);
    expect(g.accounts).toMatchObject({ total: 4, inPeriod: 3, activated: 2 });
    expect(g.accounts.activationRate).toBeCloseTo(2 / 3);
    expect(g.newsletter).toMatchObject({ total: 2, inPeriod: 1, bySource: [{ source: "footer", count: 1 }] });
  });
  it("has no rate when nobody joined", () => {
    expect(summarizeGrowth([user(90)], [], 7, now).accounts.activationRate).toBeNull();
  });
});
