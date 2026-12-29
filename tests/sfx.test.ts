import { describe, expect, it } from "vitest";
import { RECIPES } from "@/lib/sfx";

describe("sound recipes", () => {
  const all = Object.entries(RECIPES);
  it("every note is audible, short, and quiet enough", () => {
    for (const [name, notes] of all) {
      for (const [f, d, w, g] of notes) {
        expect(f, name).toBeGreaterThan(100);
        expect(f, name).toBeLessThan(3000);
        expect(d, name).toBeGreaterThan(0);
        expect(d, name).toBeLessThanOrEqual(0.5);
        expect(w, name).toBeGreaterThanOrEqual(0);
        expect(g ?? 0.06, name).toBeLessThanOrEqual(0.08);
      }
    }
  });
  it("whole effects stay under a second", () => {
    for (const [name, notes] of all) {
      const end = Math.max(...notes.map(([, d, w]) => d + w));
      expect(end, name).toBeLessThan(1);
    }
  });
  it("rising effects rise and falling effects fall", () => {
    const first = (n: readonly (readonly [number, ...unknown[]])[]) => n[0][0];
    const last = (n: readonly (readonly [number, ...unknown[]])[]) => n[n.length - 1][0];
    expect(last(RECIPES.on)).toBeGreaterThan(first(RECIPES.on));
    expect(last(RECIPES.open)).toBeGreaterThan(first(RECIPES.open));
    expect(last(RECIPES.off)).toBeLessThan(first(RECIPES.off));
    expect(last(RECIPES.close)).toBeLessThan(first(RECIPES.close));
    expect(last(RECIPES.error)).toBeLessThan(first(RECIPES.error));
    expect(last(RECIPES.undo)).toBeLessThan(first(RECIPES.undo));
  });
  it("level up is the longest effect", () => {
    const len = (n: readonly (readonly [number, number, number, ...unknown[]])[]) => Math.max(...n.map(([, d, w]) => d + w));
    for (const [name, notes] of all) if (name !== "levelUp") expect(len(RECIPES.levelUp)).toBeGreaterThan(len(notes));
  });
});
