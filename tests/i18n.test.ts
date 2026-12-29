import { describe, expect, it } from "vitest";
import { GUIDES } from "@/data/guides";
import { GUIDES_ES } from "@/data/guides-es";
import { getGuideEs, hasSpanishGuide, numberTokens, spanishGuides } from "@/lib/i18n";

describe("Spanish guides", () => {
  it("every Spanish guide has an English original", () => {
    for (const slug of Object.keys(GUIDES_ES)) expect(GUIDES.some((g) => g.slug === slug), slug).toBe(true);
  });

  it("keeps the English structure: same paragraph count, same card block", () => {
    for (const slug of Object.keys(GUIDES_ES)) {
      const en = GUIDES.find((g) => g.slug === slug)!;
      const es = GUIDES_ES[slug];
      expect(es.body.length, slug).toBe(en.body.length);
      expect(!!es.cardHeading, `${slug} card heading`).toBe(!!en.cardList);
    }
  });

  it("carries every number from the English text, and adds none (facts can't drift in translation)", () => {
    for (const slug of Object.keys(GUIDES_ES)) {
      const en = GUIDES.find((g) => g.slug === slug)!;
      const es = GUIDES_ES[slug];
      expect(numberTokens([es.title, es.excerpt, ...es.body]), slug).toEqual(numberTokens([en.title, en.excerpt, ...en.body]));
    }
  });

  it("has no empty fields", () => {
    for (const g of spanishGuides()) {
      expect(g.title.length).toBeGreaterThan(10);
      expect(g.excerpt.length).toBeGreaterThan(10);
      expect(g.body.every((p) => p.trim().length > (p.startsWith("## ") ? 8 : 40))).toBe(true);
    }
  });

  it("merges the Spanish words over the English guide's date, slug and card list", () => {
    const g = getGuideEs("roberto-clemente-topps-run")!;
    const en = GUIDES.find((x) => x.slug === g.slug)!;
    expect(g.date).toBe(en.date);
    expect(g.cardList?.slugs).toEqual(en.cardList?.slugs);
    expect(g.cardList?.heading).toBe(GUIDES_ES["roberto-clemente-topps-run"].cardHeading);
    expect(g.title).not.toBe(en.title);
  });

  it("covers every guide on the site, so the English list can't grow past the Spanish one unnoticed", () => {
    expect(GUIDES.filter((g) => !hasSpanishGuide(g.slug)).map((g) => g.slug)).toEqual([]);
  });

  it("knows which guides are translated", () => {
    expect(hasSpanishGuide("raw-vs-graded")).toBe(true);
    expect(hasSpanishGuide("every-tier-1-jordan-card")).toBe(true);
    expect(hasSpanishGuide("nope")).toBe(false);
    expect(getGuideEs("nope")).toBeUndefined();
  });
});

describe("numberTokens", () => {
  it("ignores thousands separators and sorts", () => {
    expect(numberTokens(["3,000 hits in 1972"])).toEqual(["1972", "3000"]);
    expect(numberTokens(["3.000 hits en 1972"])).toEqual(["1972", "3000"]);
    expect(numberTokens(["no numbers"])).toEqual([]);
  });
});
