import { describe, expect, it } from "vitest";
import { allTrophies, countTrophies, levelFor, newlyEarned, streakTrophies, varietyTrophies } from "@/lib/progress";

const row = (id: string, year: number, manufacturer: string, cardType = "Base") => ({ id, year, attributes: { manufacturer, cardType } });

describe("levelFor", () => {
  it("starts at Rookie and climbs at the thresholds", () => {
    expect(levelFor(0)).toMatchObject({ level: 1, title: "Rookie", next: 5, into: 0, pct: 0 });
    expect(levelFor(4)).toMatchObject({ level: 1, into: 4 });
    expect(levelFor(5)).toMatchObject({ level: 2, title: "Bench Warmer", min: 5, next: 15, into: 0 });
    expect(levelFor(100).title).toBe("All-Star");
  });
  it("caps at Legend with a full bar", () => {
    expect(levelFor(5000)).toMatchObject({ title: "Legend", next: null, pct: 1 });
  });
  it("tolerates junk", () => {
    expect(levelFor(-3).level).toBe(1);
    expect(levelFor(7.9).level).toBe(2);
  });
});

describe("count trophies", () => {
  it("marks milestones done and caps progress", () => {
    const t = countTrophies(12);
    expect(t.filter((x) => x.done).map((x) => x.id)).toEqual(["first-card", "ten"]);
    expect(t.find((x) => x.id === "fifty")).toMatchObject({ have: 12, need: 50, done: false });
  });
});

describe("variety trophies", () => {
  const rows = [
    row("1", 1986, "Fleer"), row("2", 1990, "Fleer", "Insert"), row("3", 1996, "Topps", "Base Parallel"),
    ...Array.from({ length: 10 }, (_, i) => row(`u${i}`, 1995, "Upper Deck")),
  ];
  it("nothing owned → nothing done", () => {
    expect(varietyTrophies(rows, new Set()).every((t) => !t.done)).toBe(true);
  });
  it("detects brands, decades, insert, parallel, day one", () => {
    const t = Object.fromEntries(varietyTrophies(rows, new Set(["1", "2", "3"])).map((x) => [x.id, x]));
    expect(t["brand-hopper"]).toMatchObject({ have: 2, done: false });
    expect(t["era-hopper"]).toMatchObject({ have: 2, done: false });
    expect(t["insert-hunter"].done).toBe(true);
    expect(t["parallel"].done).toBe(true);
    expect(t["day-one"].done).toBe(true);
  });
  it("half-set only counts manufacturers with 10+ cards", () => {
    const small = varietyTrophies(rows, new Set(["1", "2"])).find((x) => x.id === "half-set")!;
    expect(small.have).toBe(0); // Fleer has only 2 cards
    const four = new Set(["u0", "u1", "u2", "u3"]);
    expect(varietyTrophies(rows, four).find((x) => x.id === "half-set")).toMatchObject({ have: 40, done: false });
    const five = new Set(["u0", "u1", "u2", "u3", "u4"]);
    expect(varietyTrophies(rows, five).find((x) => x.id === "half-set")).toMatchObject({ have: 50, done: true });
  });
});

describe("newlyEarned", () => {
  const t = allTrophies(10, []);
  it("first visit is silent", () => expect(newlyEarned(t, null)).toEqual([]));
  it("reports only unseen earned trophies", () => {
    expect(newlyEarned(t, ["first-card"]).map((x) => x.id)).toEqual(["ten"]);
    expect(newlyEarned(t, ["first-card", "ten"])).toEqual([]);
  });
});

describe("streakTrophies", () => {
  it("unlocks by the best streak and shows progress toward the next", () => {
    const t = streakTrophies(5);
    expect(t.map((x) => [x.id, x.done])).toEqual([["streak-3", true], ["streak-7", false], ["streak-30", false], ["streak-100", false]]);
    expect(t[1]).toMatchObject({ have: 5, need: 7 });
    expect(t[0]).toMatchObject({ have: 3, need: 3 });
  });
  it("is all locked with no streak, and clamps junk input", () => {
    expect(streakTrophies(0).every((x) => !x.done && x.have === 0)).toBe(true);
    expect(streakTrophies(-4).every((x) => !x.done)).toBe(true);
    expect(streakTrophies(250).every((x) => x.done)).toBe(true);
  });
  it("doesn't reuse a card-count trophy's name or id", () => {
    const all = [...countTrophies(0), ...streakTrophies(0)];
    expect(new Set(all.map((x) => x.name)).size).toBe(all.length);
    expect(new Set(all.map((x) => x.id)).size).toBe(all.length);
  });
});
