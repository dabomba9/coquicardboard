import { describe, it, expect } from "vitest";
import { cardSearchQuery } from "@/lib/card-about";

// The card page built `${card.name} ${player}`. TCDB names already END with the
// player and carry a " - " between set and subset, so the query repeated the
// name and eBay scored it as an exact-phrase miss: the G22 sold search returned
// 0 results that way, and 2 real G22 sales with the tuned query.

const TCDB = "1998 Upper Deck Michael Jordan Living Legend - Game Action Silver #G22 Michael Jordan";

describe("cardSearchQuery", () => {
  it("prefers a catalog-supplied query outright", () => {
    expect(cardSearchQuery(TCDB, "Michael Jordan", "1998 upper deck game action jordan G22 230"))
      .toBe("1998 upper deck game action jordan G22 230");
  });

  it("ignores a blank tuned query", () => {
    expect(cardSearchQuery(TCDB, "Michael Jordan", "   ")).not.toBe("");
    expect(cardSearchQuery(TCDB, "Michael Jordan", null)).toContain("Game Action Silver");
  });

  it("does not APPEND a player the name already carries", () => {
    // This name says "Michael Jordan" twice on its own — once in the product
    // name ("Upper Deck Michael Jordan Living Legend") and once as the player
    // suffix. The point is that we add no further copy, not that we reduce it.
    const before = TCDB.toLowerCase().split("michael jordan").length - 1;
    const after = cardSearchQuery(TCDB, "Michael Jordan").toLowerCase().split("michael jordan").length - 1;
    expect(before).toBe(2);
    expect(after).toBe(before);
  });

  it("drops the subset dash", () => {
    expect(cardSearchQuery(TCDB, "Michael Jordan")).not.toContain(" - ");
    expect(cardSearchQuery(TCDB, "Michael Jordan")).toContain("Living Legend Game Action Silver");
  });

  it("keeps the card number and set, which are what actually match", () => {
    const q = cardSearchQuery(TCDB, "Michael Jordan");
    expect(q).toContain("#G22");
    expect(q).toContain("1998");
  });

  it("still appends a player the name omits", () => {
    expect(cardSearchQuery("1986 Fleer #57", "Michael Jordan")).toBe("1986 Fleer #57 Michael Jordan");
  });

  it("is case-insensitive about the player already being present", () => {
    expect(cardSearchQuery("1998 MJx Timepieces Bronze #33 michael jordan", "Michael Jordan"))
      .toBe("1998 MJx Timepieces Bronze #33 michael jordan");
  });

  it("collapses stray whitespace", () => {
    expect(cardSearchQuery("1998   Upper  Deck   #1 Michael Jordan", "Michael Jordan"))
      .toBe("1998 Upper Deck #1 Michael Jordan");
  });
});
