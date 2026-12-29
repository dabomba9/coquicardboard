import { describe, expect, it } from "vitest";
import { badgeImageUrl, embedSnippets, isSafeUsername, pickBadgeCatalog } from "@/lib/badge";

const cats = [
  { catalog: "mj-hierarchy", owned_cards: 84, total_cards: 378 },
  { catalog: "mamba-hierarchy", owned_cards: 10, total_cards: 141 },
  { catalog: "clemente-vault", owned_cards: 0, total_cards: 256 },
];

describe("pickBadgeCatalog", () => {
  it("uses the requested catalog when the collector has progress in it", () => {
    expect(pickBadgeCatalog(cats, "mamba-hierarchy")).toMatchObject({ catalog: "mamba-hierarchy", owned: 10, total: 141, pct: 7 });
  });
  it("falls back to the catalog with the most owned cards", () => {
    expect(pickBadgeCatalog(cats)?.catalog).toBe("mj-hierarchy");
    expect(pickBadgeCatalog(cats, "nope")?.catalog).toBe("mj-hierarchy");
  });
  it("doesn't badge a catalog with nothing owned, even if asked", () => {
    expect(pickBadgeCatalog(cats, "clemente-vault")?.catalog).toBe("mj-hierarchy");
  });
  it("returns null with nothing to show, and ignores empty catalogs", () => {
    expect(pickBadgeCatalog([])).toBeNull();
    expect(pickBadgeCatalog([{ catalog: "x", owned_cards: 0, total_cards: 10 }])).toBeNull();
    expect(pickBadgeCatalog([{ catalog: "x", owned_cards: 5, total_cards: 0 }])).toBeNull();
  });
  it("never reports more owned than the total", () => {
    expect(pickBadgeCatalog([{ catalog: "x", owned_cards: 9, total_cards: 5 }])).toMatchObject({ owned: 5, pct: 100 });
  });
  it("breaks ties by catalog name so the badge doesn't flip between catalogs", () => {
    const tie = [{ catalog: "b", owned_cards: 3, total_cards: 9 }, { catalog: "a", owned_cards: 3, total_cards: 9 }];
    expect(pickBadgeCatalog(tie)?.catalog).toBe("a");
  });
});

describe("embed snippets", () => {
  const site = "https://coquicardboard.com";
  it("links the badge image to the profile in each format", () => {
    const s = embedSnippets(site, "dustin", "mj-hierarchy", "Michael Jordan Hierarchy");
    const img = "https://coquicardboard.com/api/badge/dustin?c=mj-hierarchy";
    expect(s.html).toContain(`<a href="https://coquicardboard.com/u/dustin"><img src="${img}"`);
    expect(s.bbcode).toBe(`[url=https://coquicardboard.com/u/dustin][img]${img}[/img][/url]`);
    expect(s.markdown).toContain(`](https://coquicardboard.com/u/dustin)`);
    expect(s.markdown).toContain(`(${img})`);
  });
  it("omits the catalog query when there is none, and encodes odd usernames", () => {
    expect(badgeImageUrl(site, "a b")).toBe("https://coquicardboard.com/api/badge/a%20b");
  });
  it("only accepts plain usernames", () => {
    expect(isSafeUsername("dustin_r-1.x")).toBe(true);
    for (const bad of ["", "a b", "../x", "a/b", "<script>", "x".repeat(41)]) expect(isSafeUsername(bad)).toBe(false);
  });
});
