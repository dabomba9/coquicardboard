import { describe, expect, it } from "vitest";
import { awayLabel, nextMissing, setProgress } from "@/lib/set-progress";

const cards = ["a", "b", "c", "d", "e"].map((id) => ({ id }));

describe("setProgress", () => {
  it("counts owned cards from this set only", () => {
    const p = setProgress(cards, new Set(["a", "c", "zzz"]));
    expect(p).toMatchObject({ owned: 2, total: 5, missing: 3, complete: false });
    expect(p.pct).toBeCloseTo(0.4);
  });
  it("flags a complete set, and handles an empty one", () => {
    expect(setProgress(cards, new Set(cards.map((c) => c.id))).complete).toBe(true);
    expect(setProgress([], new Set()).complete).toBe(false);
    expect(setProgress([], new Set()).pct).toBe(0);
  });
});

describe("nextMissing", () => {
  it("lists priced cards cheapest first, then unpriced in checklist order", () => {
    const prices = new Map([["d", 5], ["b", 20], ["e", 1]]);
    expect(nextMissing(cards, new Set(["a"]), prices, 4).map((c) => c.id)).toEqual(["e", "d", "b", "c"]);
  });
  it("skips owned cards and respects the limit", () => {
    expect(nextMissing(cards, new Set(["a", "b"]), new Map(), 2).map((c) => c.id)).toEqual(["c", "d"]);
  });
  it("breaks price ties by checklist order", () => {
    const prices = new Map([["c", 3], ["b", 3]]);
    expect(nextMissing(cards, new Set(), prices, 2).map((c) => c.id)).toEqual(["b", "c"]);
  });
  it("returns nothing when the set is complete", () => {
    expect(nextMissing(cards, new Set(cards.map((c) => c.id)), new Map())).toEqual([]);
  });
});

describe("awayLabel", () => {
  it("words each state", () => {
    expect(awayLabel(setProgress(cards, new Set()))).toBe("5 cards to collect");
    expect(awayLabel(setProgress(cards, new Set(["a"])))).toBe("4 away from finishing this set");
    expect(awayLabel(setProgress(cards, new Set(["a", "b", "c", "d"])))).toBe("1 card away from finishing this set");
    expect(awayLabel(setProgress(cards, new Set(cards.map((c) => c.id))))).toBe("Set complete!");
  });
});
