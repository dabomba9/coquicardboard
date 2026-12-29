import { describe, expect, it } from "vitest";
import { THEME_CHOICES, activeChoice, parsePalette } from "@/lib/palettes";

describe("palettes", () => {
  it("accepts only known palette ids", () => {
    expect(parsePalette("amber")).toBe("amber");
    expect(parsePalette("gameboy")).toBe("gameboy");
    expect(parsePalette("hacker")).toBeNull();
    expect(parsePalette("")).toBeNull();
    expect(parsePalette(null)).toBeNull();
    expect(parsePalette(undefined)).toBeNull();
  });
  it("a saved palette wins over the resolved mode; otherwise follow the mode", () => {
    expect(activeChoice("dark", "amber")).toBe("amber");
    expect(activeChoice("light", "gameboy")).toBe("gameboy");
    expect(activeChoice("light", null)).toBe("light");
    expect(activeChoice("dark", null)).toBe("dark");
    expect(activeChoice(undefined, null)).toBe("dark");
  });
  it("every choice has a unique id and a valid palette/base", () => {
    expect(new Set(THEME_CHOICES.map((c) => c.id)).size).toBe(THEME_CHOICES.length);
    for (const c of THEME_CHOICES) {
      expect(["light", "dark"]).toContain(c.base);
      expect(c.palette === null || parsePalette(c.palette) !== null).toBe(true);
      expect(c.swatch).toHaveLength(3);
    }
  });
});
