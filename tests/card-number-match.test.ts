import { describe, it, expect } from "vitest";
import { titleHasCardNumber } from "@/lib/ebay-match";

// The gate that stops one Game Action Silver listing being stored as all thirty
// cards. requiredTokenGroups strips numbers (right for price comps, wrong for
// images of a set whose cards all share a name), so this carries the number.

describe("titleHasCardNumber — letter-prefixed numbers (G1, T14)", () => {
  const title = "1998-99 UD MJ Living Legend Game Action Silver #G6 Michael Jordan /230 PSA 8";

  it("matches the number it names, with or without the hash", () => {
    expect(titleHasCardNumber(title, "G6")).toBe(true);
    expect(titleHasCardNumber(title, "#G6")).toBe(true);
    expect(titleHasCardNumber("Jordan Game Action Silver G6 /230", "G6")).toBe(true);
  });

  it("rejects every other card in the set — the bug that caused this", () => {
    for (const n of ["G1", "G2", "G3", "G4", "G5", "G7", "G30"]) {
      expect(titleHasCardNumber(title, n)).toBe(false);
    }
  });

  it("does not match a prefix of a longer number", () => {
    const g10 = "Game Action Silver #G10 Michael Jordan /230";
    expect(titleHasCardNumber(g10, "G1")).toBe(false);
    expect(titleHasCardNumber(g10, "G10")).toBe(true);
  });
});

describe("titleHasCardNumber — bare numbers require the hash", () => {
  it("matches #14", () => {
    expect(titleHasCardNumber("1998 UD MJx Timepieces Bronze #14 Jordan /230", "14")).toBe(true);
  });

  it("ignores a bare 14 that is really something else", () => {
    // Without the hash rule, the serial and the year would both false-positive.
    expect(titleHasCardNumber("1998 UD MJx Timepieces Bronze Jordan 14/230", "14")).toBe(false);
    expect(titleHasCardNumber("1998 UD MJx Timepieces Bronze Jordan /230", "19")).toBe(false);
  });

  it("does not match inside a longer serial", () => {
    expect(titleHasCardNumber("Timepieces Bronze #140/230 Jordan", "14")).toBe(false);
    expect(titleHasCardNumber("Timepieces Bronze #110 Jordan /230", "110")).toBe(true);
  });

  it("is false when the title carries no number at all", () => {
    expect(titleHasCardNumber("Michael Jordan Game Action Silver /230", "G1")).toBe(false);
    expect(titleHasCardNumber("Michael Jordan Timepieces Bronze /230", "14")).toBe(false);
  });
});

describe("titleHasCardNumber — nothing to match on", () => {
  it("is false for a missing or blank card number", () => {
    expect(titleHasCardNumber("anything at all #G1", null)).toBe(false);
    expect(titleHasCardNumber("anything at all #G1", undefined)).toBe(false);
    expect(titleHasCardNumber("anything at all #G1", "  ")).toBe(false);
    expect(titleHasCardNumber("anything at all #G1", "#")).toBe(false);
  });
});
