import { describe, it, expect } from "vitest";
import { titleMatchesVariant } from "@/lib/ebay-match";

// Game Action runs Silver /230, Red /2300 and Gold /23 over the same G1-G30,
// so the card number does not identify the card. A web search for the Silver
// #G1 returned a Red stamped 0037/2300 and the number-only gate accepted it.

const SILVER = "1998 Upper Deck Michael Jordan Living Legend - Game Action Silver #G1 Michael Jordan";
const BRONZE = "1998 Upper Deck MJx - Timepieces Bronze #33 Michael Jordan";

describe("titleMatchesVariant — print run", () => {
  it("rejects the /2300 Red that slipped through", () => {
    expect(titleMatchesVariant("Michael Jordan Game Action #G1 0037/2300", SILVER, 230)).toBe(false);
  });

  it("accepts our own /230", () => {
    expect(titleMatchesVariant("Jordan Game Action Silver #G1 061/230", SILVER, 230)).toBe(true);
  });

  it("does not confuse /230 with /2300 by substring", () => {
    expect(titleMatchesVariant("Game Action Silver #G1 /2300", SILVER, 230)).toBe(false);
    expect(titleMatchesVariant("Game Action Silver #G1 /23", SILVER, 230)).toBe(false);
  });

  it("ignores a leading zero in the serial", () => {
    expect(titleMatchesVariant("Game Action Silver #G1 0061/0230", SILVER, 230)).toBe(true);
  });

  it("allows a title that states no print run at all", () => {
    expect(titleMatchesVariant("Jordan Game Action Silver #G1 PSA 8", SILVER, 230)).toBe(true);
  });
});

describe("titleMatchesVariant — parallel colour", () => {
  it("requires the parallel our card names", () => {
    expect(titleMatchesVariant("Jordan Game Action Red #G1 /230", SILVER, 230)).toBe(false);
    expect(titleMatchesVariant("Jordan Game Action Gold #G1 /230", SILVER, 230)).toBe(false);
  });

  it("accepts the matching parallel", () => {
    expect(titleMatchesVariant("Jordan Game Action Silver #G1 /230", SILVER, 230)).toBe(true);
  });

  it("rejects a title naming no parallel when ours does", () => {
    expect(titleMatchesVariant("Jordan Game Action #G1 /230", SILVER, 230)).toBe(false);
  });

  it("works for Timepieces Bronze too", () => {
    expect(titleMatchesVariant("MJx Timepieces Bronze #33 137/230", BRONZE, 230)).toBe(true);
    expect(titleMatchesVariant("MJx Timepieces Red #33 /2300", BRONZE, 230)).toBe(false);
  });
});

describe("titleMatchesVariant — nothing to check", () => {
  it("passes when our name carries no parallel and no run is given", () => {
    expect(titleMatchesVariant("2002-03 Ultimate Collection #67 Jordan",
      "2002-03 Upper Deck Ultimate Collection #67 Michael Jordan", null)).toBe(true);
  });
});
