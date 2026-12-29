import { describe, expect, it } from "vitest";
import { localDateKey, milestoneAt, parseStreak, pickDaily, recordVisit, utcDateKey } from "@/lib/daily";

describe("date keys", () => {
  it("formats UTC and local dates as YYYY-MM-DD", () => {
    expect(utcDateKey(new Date("2026-12-30T03:00:00Z"))).toBe("2026-12-30");
    expect(localDateKey(new Date(2026, 0, 5, 23, 59))).toBe("2026-01-05");
  });
});

describe("pickDaily", () => {
  const items = Array.from({ length: 50 }, (_, i) => i);
  it("is stable for a date and varies across dates", () => {
    expect(pickDaily(items, "2026-12-30")).toBe(pickDaily(items, "2026-12-30"));
    const picks = new Set(Array.from({ length: 14 }, (_, d) => pickDaily(items, `2026-12-${String(d + 1).padStart(2, "0")}`)));
    expect(picks.size).toBeGreaterThan(8);
  });
  it("returns null for an empty list", () => {
    expect(pickDaily([], "2026-12-30")).toBeNull();
  });
});

describe("recordVisit", () => {
  it("starts at 1", () => {
    expect(recordVisit(null, "2026-12-30")).toEqual({ last: "2026-12-30", count: 1, best: 1 });
  });
  it("ignores a second visit the same day", () => {
    const s = { last: "2026-12-30", count: 4, best: 6 };
    expect(recordVisit(s, "2026-12-30")).toBe(s);
  });
  it("extends on the next day, including across month and year ends", () => {
    expect(recordVisit({ last: "2026-12-31", count: 2, best: 2 }, "2027-01-01")).toEqual({ last: "2027-01-01", count: 3, best: 3 });
    expect(recordVisit({ last: "2028-02-28", count: 1, best: 1 }, "2028-02-29").count).toBe(2);
  });
  it("resets after a missed day but keeps the best", () => {
    expect(recordVisit({ last: "2026-12-27", count: 9, best: 9 }, "2026-12-30")).toEqual({ last: "2026-12-30", count: 1, best: 9 });
  });
  it("leaves things alone if the clock goes backwards", () => {
    const s = { last: "2026-12-30", count: 3, best: 3 };
    expect(recordVisit(s, "2026-12-29")).toBe(s);
  });
});

describe("parseStreak", () => {
  it("accepts a valid record and rejects junk", () => {
    expect(parseStreak('{"last":"2026-12-30","count":2,"best":5}')).toEqual({ last: "2026-12-30", count: 2, best: 5 });
    expect(parseStreak("nope")).toBeNull();
    expect(parseStreak('{"last":"x","count":2,"best":5}')).toBeNull();
    expect(parseStreak('{"last":"2026-12-30","count":0,"best":5}')).toBeNull();
    expect(parseStreak(null)).toBeNull();
  });
});

describe("milestoneAt", () => {
  it("fires on the exact milestone day only", () => {
    expect(milestoneAt(3)?.name).toBe("Hat Trick");
    expect(milestoneAt(7)?.name).toBe("Full Week");
    expect(milestoneAt(4)).toBeNull();
  });
});
