import { describe, expect, it } from "vitest";
import { isOgImageType, pickShowcase, profileSubtitle, truncate } from "@/lib/og-data";

describe("isOgImageType", () => {
  it("accepts what Satori can draw and rejects the rest", () => {
    for (const t of ["image/jpeg", "image/jpg", "image/png", "image/gif", "image/png; charset=x"]) expect(isOgImageType(t)).toBe(true);
    for (const t of ["image/webp", "image/svg+xml", "text/html", "", null, undefined]) expect(isOgImageType(t)).toBe(false);
  });
});

describe("truncate", () => {
  it("shortens long text with an ellipsis and leaves short text alone", () => {
    expect(truncate("short", 10)).toBe("short");
    expect(truncate("a very long card name indeed", 10)).toBe("a very lo…");
    expect(truncate("a very long card name indeed", 10).length).toBe(10);
  });
});

describe("pickShowcase", () => {
  const h = (card_id: string, tier_id: number | null) => ({ card_id, tier_id });
  const images = new Map([["a", "A.jpg"], ["b", "B.jpg"], ["c", "C.jpg"], ["d", "D.jpg"], ["e", "E.jpg"]]);
  it("takes the rarest tiers first, vault cards last, skipping cards without an image", () => {
    const out = pickShowcase([h("a", null), h("x", 1), h("b", 3), h("c", 1), h("d", 2)], images, 3);
    expect(out.map((o) => o.holding.card_id)).toEqual(["c", "d", "b"]);
    expect(out[0].image).toBe("C.jpg");
  });
  it("uses each card once and respects the limit", () => {
    expect(pickShowcase([h("a", 1), h("a", 1), h("b", 1)], images, 4).map((o) => o.holding.card_id)).toEqual(["a", "b"]);
    expect(pickShowcase([h("a", 1), h("b", 1), h("c", 1)], images, 2)).toHaveLength(2);
  });
  it("returns nothing when no card has an image", () => {
    expect(pickShowcase([h("x", 1)], images)).toEqual([]);
  });
});

describe("profileSubtitle", () => {
  it("words level and count", () => {
    expect(profileSubtitle(3, "Role Player", 18)).toBe("Lv 3 · Role Player · 18 cards");
    expect(profileSubtitle(1, "Rookie", 1)).toBe("Lv 1 · Rookie · 1 card");
    expect(profileSubtitle(6, "MVP", 1200)).toBe("Lv 6 · MVP · 1,200 cards");
  });
});
