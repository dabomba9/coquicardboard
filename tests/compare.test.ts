import { describe, expect, it } from "vitest";
import { cleanSlugs, compareHref, MAX_COMPARE, parseCompareList, parseCompareParam, toggleCompare } from "@/lib/compare";

describe("toggleCompare", () => {
  it("adds, removes, and refuses a fourth", () => {
    let r = toggleCompare([], "a");
    r = toggleCompare(r.list, "b");
    r = toggleCompare(r.list, "c");
    expect(r).toEqual({ list: ["a", "b", "c"], full: false });
    expect(toggleCompare(r.list, "d")).toEqual({ list: ["a", "b", "c"], full: true });
    expect(toggleCompare(r.list, "b")).toEqual({ list: ["a", "c"], full: false });
  });
});

describe("parsing", () => {
  it("cleans slugs: valid only, unique, capped", () => {
    expect(cleanSlugs(["a", "a", "b c", "<x>", 5, "d", "e", "f"])).toEqual(["a", "d", "e"]);
    expect(cleanSlugs([]).length).toBeLessThanOrEqual(MAX_COMPARE);
  });
  it("reads stored lists defensively", () => {
    expect(parseCompareList(null)).toEqual([]);
    expect(parseCompareList("nope")).toEqual([]);
    expect(parseCompareList('{"a":1}')).toEqual([]);
    expect(parseCompareList('["a","b"]')).toEqual(["a", "b"]);
  });
  it("reads the URL param, including repeated params", () => {
    expect(parseCompareParam("a,b,,c,d")).toEqual(["a", "b", "c"]);
    expect(parseCompareParam(["a", "b,c"])).toEqual(["a", "b", "c"]);
    expect(parseCompareParam(undefined)).toEqual([]);
  });
  it("builds the compare link", () => {
    expect(compareHref(["a", "b-1"])).toBe("/compare?cards=a,b-1");
  });
});
