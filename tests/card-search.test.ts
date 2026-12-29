import { describe, expect, it } from "vitest";
import { addRecent, isEmptySearch, parseRecent, parseSearch, rowDetail } from "@/lib/card-search";

describe("parseSearch", () => {
  it("splits year, flags and name words", () => {
    expect(parseSearch("1986 fleer rookie")).toEqual({ terms: ["fleer"], year: 1986, rookie: true, insert: false, parallel: false });
    expect(parseSearch("Upper Deck insert 1999")).toMatchObject({ terms: ["upper", "deck"], year: 1999, insert: true });
    expect(parseSearch("rc  parallel")).toMatchObject({ terms: [], rookie: true, parallel: true });
  });
  it("only treats the first 4-digit year as a year, and ignores out-of-range numbers", () => {
    expect(parseSearch("1986 1987")).toMatchObject({ year: 1986, terms: ["1987"] });
    expect(parseSearch("#1234")).toMatchObject({ year: null, terms: ["#1234"] });
    expect(parseSearch("5000")).toMatchObject({ year: null, terms: ["5000"] });
  });
  it("strips characters that would break a filter", () => {
    expect(parseSearch('fleer,(rookie) "50%"').terms).toEqual(["fleer", "50"]);
    expect(parseSearch("a_b*").terms).toEqual(["a", "b"]);
  });
  it("flags empty searches", () => {
    expect(isEmptySearch(parseSearch("  "))).toBe(true);
    expect(isEmptySearch(parseSearch(",,"))).toBe(true);
    expect(isEmptySearch(parseSearch("rookie"))).toBe(false);
  });
});

describe("rowDetail", () => {
  it("shows year and set unless the name already has them", () => {
    expect(rowDetail({ name: "Michael Jordan Rookie", year: 1986, set: "Fleer" })).toBe("1986 · Fleer");
    expect(rowDetail({ name: "1986-87 Fleer #57 Michael Jordan", year: 1986, set: "Fleer" })).toBeNull();
    expect(rowDetail({ name: "1986-87 #57 Michael Jordan", year: 1986, set: "Fleer" })).toBe("Fleer");
    expect(rowDetail({ name: "x" })).toBeNull();
  });
});

describe("recent searches", () => {
  it("puts the newest first, de-dupes case-insensitively and caps at five", () => {
    expect(addRecent(["b", "ab"], "AB ")).toEqual(["AB", "b"]);
    expect(addRecent(["1", "2", "3", "4", "5"], "new")).toEqual(["new", "1", "2", "3", "4"]);
  });
  it("ignores queries under two characters", () => {
    expect(addRecent(["a1"], " x ")).toEqual(["a1"]);
  });
  it("parses stored JSON defensively", () => {
    expect(parseRecent('["a","b"]')).toEqual(["a", "b"]);
    expect(parseRecent('{"a":1}')).toEqual([]);
    expect(parseRecent("nope")).toEqual([]);
    expect(parseRecent(null)).toEqual([]);
  });
});
