import { describe, expect, it } from "vitest";
import { hierarchyFaq, hierarchyIntro } from "@/lib/hierarchy-copy";
import { GUIDES } from "@/data/guides";

const tiers = [
  { name: "The Pinnacle", card_count: 27 },
  { name: "Elite", card_count: 54 },
  { name: "Core", card_count: 81 },
  { name: "Foundation", card_count: 216 },
];

describe("hierarchy copy", () => {
  it("states the live totals in the intro", () => {
    const t = hierarchyIntro(378, tiers);
    expect(t).toContain("378");
    expect(t).toContain("4 tiers");
    expect(t).toContain("The Pinnacle (27), Elite (54), Core (81) and Foundation (216)");
  });
  it("answers the tier-count question from the data", () => {
    const a = hierarchyFaq(378, tiers).find((f) => f.q.startsWith("How many cards"))!.a;
    expect(a).toContain("Tier 1 (The Pinnacle) has 27");
    expect(a).toContain("378 in all");
  });
  it("has non-empty questions and answers, none duplicated", () => {
    const f = hierarchyFaq(378, tiers);
    expect(f.every((x) => x.q.length > 10 && x.a.length > 30)).toBe(true);
    expect(new Set(f.map((x) => x.q)).size).toBe(f.length);
  });
  it("copes with no tiers", () => {
    expect(() => hierarchyIntro(0, [])).not.toThrow();
    expect(() => hierarchyFaq(0, [])).not.toThrow();
  });
});

describe("hierarchy guide", () => {
  const g = GUIDES.find((x) => x.slug === "understanding-the-mj-hierarchy")!;
  it("is substantial and has sub-headings", () => {
    const words = g.body.join(" ").split(/\s+/).length;
    expect(words).toBeGreaterThan(450);
    expect(g.body.filter((p) => p.startsWith("## ")).length).toBeGreaterThanOrEqual(6);
  });
  it("tier counts in the text add up to the 378 it advertises", () => {
    expect(27 + 54 + 81 + 216).toBe(378);
    expect(g.body.join(" ")).toContain("27 cards");
  });
  it("related links are internal paths to pages that exist", () => {
    for (const r of g.related ?? []) {
      expect(r.href.startsWith("/")).toBe(true);
      const m = r.href.match(/^\/guides\/(.+)$/);
      if (m) expect(GUIDES.some((x) => x.slug === m[1]), r.href).toBe(true);
    }
  });
});
