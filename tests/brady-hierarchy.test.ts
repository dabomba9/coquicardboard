import { describe, it, expect } from "vitest";
import { loadBradyHierarchy, BRADY_TIERS } from "@/data/brady-hierarchy";
import { catalogMeta } from "@/lib/catalogs";
import { playerForCatalog } from "@/lib/image-search";
import { legendArtForCatalog } from "@/lib/legends";

describe("Brady Hierarchy (curated)", () => {
  const cards = loadBradyHierarchy();

  it("has exactly 4 tiers", () => {
    expect(BRADY_TIERS.map((t) => t.id)).toEqual([1, 2, 3, 4]);
  });

  it("is a real hierarchy: 80+ cards, each in a tier 1..4", () => {
    expect(cards.length).toBeGreaterThan(80);
    expect(cards.every((c) => c.tier_id >= 1 && c.tier_id <= 4)).toBe(true);
  });

  it("keeps Tier 1 (grails) the smallest tier", () => {
    const n = (t: number) => cards.filter((c) => c.tier_id === t).length;
    expect(n(1)).toBeGreaterThan(0);
    for (const t of [2, 3, 4]) expect(n(1)).toBeLessThan(n(t));
  });

  it("has no autographs, no 1/1s and no relic-autos", () => {
    for (const c of cards) {
      expect(c.name, c.name).not.toMatch(/\bauto(graph)?s?\b|Rookie Ticket|Signatures|Superfractor/i);
      expect(c.print_run ?? 2, c.name).toBeGreaterThan(1);
    }
  });

  it("gives every card a unique brady- slug and a Football set name", () => {
    const slugs = cards.map((c) => c.slug);
    expect(slugs.every((s) => s?.startsWith("brady-"))).toBe(true);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(cards.every((c) => c.setName.endsWith(" Football"))).toBe(true);
  });

  it("puts the 2000 Bowman Chrome Refractor rookie in Tier 1", () => {
    const grail = cards.find((c) => /2000 Bowman Chrome Refractor #236/.test(c.name));
    expect(grail?.tier_id).toBe(1);
    expect(grail?.is_rookie).toBe(true);
  });

  it("spans his career, 2000 through the Tampa Bay years", () => {
    const years = cards.map((c) => c.year);
    expect(Math.min(...years)).toBe(2000);
    expect(Math.max(...years)).toBeGreaterThanOrEqual(2020);
  });

  it("is registered as a catalog and searched as Tom Brady, with his own legend art", () => {
    expect(catalogMeta("brady-hierarchy")?.href).toBe("/brady-hierarchy");
    expect(playerForCatalog("brady-hierarchy")).toBe("Tom Brady");
    expect(legendArtForCatalog("brady-hierarchy")).toBe("/legends/brady.png");
  });
});
