import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import {
  ebayLinks,
  NUMBERED_SECTIONS,
  NUMBERED_CATALOG,
  type NumberedSection,
} from "@/lib/checklist-types";

type Card = {
  key: string;
  section: NumberedSection;
  name: string;
  cardNumber: string;
  printRun: number;
  valueLabel: string | null;
  valueCents: number | null;
  note: string;
  ebayQuery: string;
  listings: { text: string; url: string; auction?: boolean }[];
};

const data: { snapshot: string; count: number; cards: Card[] } = JSON.parse(
  readFileSync(join(process.cwd(), "data/mj-numbered.json"), "utf8")
);
const cards = data.cards;
const inSection = (s: NumberedSection) => cards.filter((c) => c.section === s);

describe("mj-numbered dataset", () => {
  it("has all 122 cards from the checklist", () => {
    expect(cards.length).toBe(122);
    expect(data.count).toBe(122);
  });

  it("splits 30 Silver / 90 Timepieces / 2 Wizards", () => {
    expect(inSection("silver").length).toBe(30);
    expect(inSection("timepieces").length).toBe(90);
    expect(inSection("wizards").length).toBe(2);
  });

  it("numbers Silver #G1..#G30", () => {
    expect(inSection("silver").map((c) => c.key)).toEqual(
      Array.from({ length: 30 }, (_, i) => `G${i + 1}`)
    );
  });

  it("skips Timepieces #46..#65, which the set doesn't include", () => {
    const nums = inSection("timepieces").map((c) => Number(c.cardNumber));
    expect(nums.filter((n) => n >= 46 && n <= 65)).toEqual([]);
    expect(Math.min(...nums)).toBe(1);
    expect(Math.max(...nums)).toBe(110);
  });

  it("stamps the right print run per section", () => {
    expect(new Set(inSection("silver").map((c) => c.printRun))).toEqual(new Set([230]));
    expect(new Set(inSection("timepieces").map((c) => c.printRun))).toEqual(new Set([230]));
    expect(new Set(inSection("wizards").map((c) => c.printRun))).toEqual(new Set([750]));
  });

  it("gives every card a unique key and name (names drive the seed slug)", () => {
    expect(new Set(cards.map((c) => c.key)).size).toBe(cards.length);
    expect(new Set(cards.map((c) => c.name)).size).toBe(cards.length);
  });

  it("takes valueCents from the low end of the label, never inventing one", () => {
    const g15 = cards.find((c) => c.key === "G15")!;
    expect(g15.valueLabel).toBe("$84 to $382");
    expect(g15.valueCents).toBe(8400);

    const g1 = cards.find((c) => c.key === "G1")!;
    expect(g1.valueLabel).toBe("$61");
    expect(g1.valueCents).toBe(6100);

    // No figure in the artifact => no number here.
    for (const c of cards.filter((x) => x.valueLabel == null)) {
      expect(c.valueCents).toBeNull();
    }
  });

  it("keeps the dated listing snapshot it was imported with", () => {
    expect(data.snapshot).toBe("2026-11-29");
    const withListings = cards.filter((c) => c.listings.length > 0);
    expect(withListings.length).toBe(39);
    for (const c of withListings) {
      for (const l of c.listings) expect(l.url).toMatch(/^https:\/\/www\.ebay\.com\//);
    }
  });

  it("gives every card eBay search terms", () => {
    for (const c of cards) expect(c.ebayQuery.trim().length).toBeGreaterThan(0);
  });

  it("notes every card, so no row is a bare checkbox", () => {
    for (const c of cards) expect(c.note.trim().length).toBeGreaterThan(0);
  });
});

describe("checklist display metadata", () => {
  it("names the catalog the seed writes to", () => {
    expect(NUMBERED_CATALOG).toBe("mj-numbered");
  });

  it("matches each counted section's total to the dataset", () => {
    for (const s of NUMBERED_SECTIONS) {
      if (s.total == null) continue;
      expect(inSection(s.key as NumberedSection).length).toBe(s.total);
    }
  });

  it("has a section for the owner's own rows", () => {
    expect(NUMBERED_SECTIONS.some((s) => s.key === "mine")).toBe(true);
  });
});

describe("ebayLinks", () => {
  const links = ebayLinks("1998 upper deck game action jordan G1 230", "n-some-slug");

  it("offers live, auction, BIN and sold searches", () => {
    expect(links.map((l) => l.label)).toEqual(["All live", "Auctions", "Buy It Now", "Sold prices"]);
  });

  it("carries the query and the right filter on each", () => {
    for (const l of links) {
      expect(l.url).toContain("https://www.ebay.com/sch/i.html?");
      expect(l.url).toContain("_nkw=1998+upper+deck+game+action+jordan+G1+230");
    }
    const by = Object.fromEntries(links.map((l) => [l.label, l.url]));
    expect(by["All live"]).not.toContain("LH_");
    expect(by["Auctions"]).toContain("LH_Auction=1");
    expect(by["Buy It Now"]).toContain("LH_BIN=1");
    expect(by["Sold prices"]).toContain("LH_Sold=1");
    expect(by["Sold prices"]).toContain("LH_Complete=1");
  });
});
