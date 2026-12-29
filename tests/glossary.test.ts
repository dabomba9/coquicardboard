import { describe, expect, it } from "vitest";
import { GLOSSARY } from "@/data/glossary";
import { GUIDES } from "@/data/guides";
import { getTerm, relatedTerms, sortedTerms, termLetter } from "@/lib/glossary";

describe("glossary data", () => {
  it("has unique, URL-safe slugs", () => {
    const slugs = GLOSSARY.map((t) => t.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs.every((s) => /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s))).toBe(true);
  });
  it("gives every term a question, a real answer and body text", () => {
    for (const t of GLOSSARY) {
      expect(t.question.endsWith("?"), t.slug).toBe(true);
      expect(t.short.length, t.slug).toBeGreaterThan(80);
      expect(t.short.length, t.slug).toBeLessThan(400);
      expect(t.body.length, t.slug).toBeGreaterThanOrEqual(2);
      expect(t.body.every((p) => p.length > 60), t.slug).toBe(true);
    }
  });
  it("only relates to terms that exist, never to itself, and links back are reachable", () => {
    for (const t of GLOSSARY) {
      expect(t.related.length, t.slug).toBeGreaterThan(0);
      for (const r of t.related) {
        expect(r, t.slug).not.toBe(t.slug);
        expect(getTerm(r), `${t.slug} → ${r}`).toBeDefined();
      }
      expect(relatedTerms(t).length).toBe(t.related.length);
    }
  });
  it("links to pages that exist (guides by slug, other paths by shape)", () => {
    for (const t of GLOSSARY) {
      for (const l of t.links ?? []) {
        expect(l.href.startsWith("/"), l.href).toBe(true);
        const g = l.href.match(/^\/guides\/([^/]+)$/);
        if (g) expect(GUIDES.some((x) => x.slug === g[1]), l.href).toBe(true);
        const gl = l.href.match(/^\/glossary\/([^/]+)$/);
        if (gl) expect(getTerm(gl[1]), l.href).toBeDefined();
      }
    }
  });
  it("sorts alphabetically and groups by first letter", () => {
    const names = sortedTerms().map((t) => t.term);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b)));
    expect(termLetter({ ...GLOSSARY[0], term: "1/1" })).toBe("#");
    expect(termLetter({ ...GLOSSARY[0], term: "refractor" })).toBe("R");
  });
  it("keeps site-specific numbers in step with the guides it cites", () => {
    // These figures appear in glossary examples and in the guides; if a guide changes, so must this.
    const tier1 = GUIDES.find((g) => g.slug === "every-tier-1-jordan-card")!.body.join(" ");
    expect(tier1).toContain("Twenty-three of these 27");
    expect(getTerm("serial-numbered-card")!.body.join(" ")).toContain("23 of the 27");
    const mamba = GUIDES.find((g) => g.slug === "black-mamba-tier-kobe-grails")!.body.join(" ");
    expect(mamba).toContain("17 in Black Mamba");
    expect(getTerm("refractor")!.links?.[0].label).toContain("17 grails");
    expect(getTerm("card-hierarchy")?.body.join(" ") ?? "").toContain("141 cards in four tiers");
  });
});
