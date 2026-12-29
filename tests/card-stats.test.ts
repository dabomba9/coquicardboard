import { describe, it, expect } from "vitest";
import { priceStats } from "@/lib/card-stats";
import type { PriceSeries } from "@/lib/queries";

const series = (grade: string, values: number[]): PriceSeries => ({
  grade_key: grade,
  points: values.map((v, i) => ({ date: `2026-0${i + 1}`, value: v })),
});

describe("priceStats", () => {
  it("computes high/low and change (latest vs first)", () => {
    const s = priceStats([series("raw", [100, 250, 200])], "raw")!;
    expect(s.high).toBe(250);
    expect(s.low).toBe(100);
    expect(s.changePct).toBe(100); // 100 -> 200
    expect(s.points).toBe(3);
  });

  it("handles a decline", () => {
    const s = priceStats([series("raw", [400, 300])], "raw")!;
    expect(s.changePct).toBe(-25);
  });

  it("returns null for fewer than two points", () => {
    expect(priceStats([series("raw", [100])], "raw")).toBeNull();
    expect(priceStats([series("raw", [])], "raw")).toBeNull();
  });

  it("returns null when the series is empty", () => {
    expect(priceStats([], "raw")).toBeNull();
  });

  it("picks the requested grade, falling back to the first", () => {
    const data = [series("raw", [10, 20]), series("PSA10", [1000, 1500])];
    expect(priceStats(data, "PSA10")!.high).toBe(1500);
    expect(priceStats(data, "missing")!.high).toBe(20); // falls back to first
  });
});

import { recentChange, ageLabel } from "@/lib/card-stats";

const dated = (grade: string, pts: [string, number][]): PriceSeries => ({ grade_key: grade, points: pts.map(([date, value]) => ({ date, value })) });

describe("recentChange", () => {
  it("measures against the newest point at least the window old", () => {
    const s = dated("raw", [["2026-08-01", 1000], ["2026-09-25", 800], ["2026-10-01", 1000], ["2026-12-30", 1200]]);
    // cutoff = Oct 1 (90 days before Dec 30): the Oct 1 point qualifies
    expect(recentChange([s], "raw")).toEqual({ pct: 20, days: 90, fromDate: "2026-10-01", toDate: "2026-12-30" });
  });
  it("falls back to the oldest point and reports the shorter span", () => {
    const s = dated("raw", [["2026-12-01", 200], ["2026-12-30", 150]]);
    expect(recentChange([s], "raw")).toMatchObject({ pct: -25, days: 29 });
  });
  it("returns null for spans under two weeks, one point, or a zero start", () => {
    expect(recentChange([dated("raw", [["2026-12-25", 100], ["2026-12-30", 200]])], "raw")).toBeNull();
    expect(recentChange([dated("raw", [["2026-12-30", 100]])], "raw")).toBeNull();
    expect(recentChange([dated("raw", [["2026-10-01", 0], ["2026-12-30", 200]])], "raw")).toBeNull();
  });
  it("sorts unordered points", () => {
    const s = dated("raw", [["2026-12-30", 150], ["2026-10-01", 100]]);
    expect(recentChange([s], "raw")?.pct).toBe(50);
  });
});

describe("ageLabel", () => {
  const now = Date.parse("2026-12-30T12:00:00Z");
  it("words recent and old dates", () => {
    expect(ageLabel("2026-12-30", now)).toEqual({ text: "today", stale: false });
    expect(ageLabel("2026-12-29", now)).toEqual({ text: "yesterday", stale: false });
    expect(ageLabel("2026-12-25", now)).toEqual({ text: "5 days ago", stale: false });
    expect(ageLabel("2026-12-02", now)).toEqual({ text: "4 weeks ago", stale: true });
    expect(ageLabel("2026-08-01", now)).toEqual({ text: "5 months ago", stale: true });
  });
  it("handles missing or bad input", () => {
    expect(ageLabel(null, now)).toBeNull();
    expect(ageLabel("nope", now)).toBeNull();
  });
});
