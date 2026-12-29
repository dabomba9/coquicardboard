import { describe, expect, it } from "vitest";
import { addView, MAX_NAME, MAX_VIEWS, parseViews, removeView, suggestName, viewQuery } from "@/lib/saved-views";
import { parseVaultParams } from "@/lib/vault-filter";

describe("viewQuery", () => {
  it("drops the page and defaults, keeps filters and sort", () => {
    expect(viewQuery(parseVaultParams({ year: "1994", type: "Insert", ownership: "needed", page: "4", sort: "name" })))
      .toBe("type=Insert&year=1994&ownership=needed&sort=name");
    expect(viewQuery(parseVaultParams({}))).toBe("");
  });
});

describe("parseViews", () => {
  it("returns [] for missing, corrupt or wrong-shaped data", () => {
    expect(parseViews(null)).toEqual([]);
    expect(parseViews("nope")).toEqual([]);
    expect(parseViews('{"a":1}')).toEqual([]);
    expect(parseViews('[{"id":1}]')).toEqual([]);
  });
  it("round-trips valid views", () => {
    const v = [{ id: "a", name: "x", qs: "year=1990" }];
    expect(parseViews(JSON.stringify(v))).toEqual(v);
  });
});

describe("addView / removeView", () => {
  it("puts the newest first and renames when the same filters are saved again", () => {
    let v = addView([], "A", "year=1990", "1");
    v = addView(v, "B", "type=Insert", "2");
    expect(v.map((x) => x.name)).toEqual(["B", "A"]);
    v = addView(v, "A renamed", "year=1990", "3");
    expect(v.map((x) => x.name)).toEqual(["A renamed", "B"]);
  });
  it("cleans and caps names, and caps the list", () => {
    expect(addView([], "   ", "q=1", "1")[0].name).toBe("Saved view");
    expect(addView([], "  a   b  ", "q=1", "1")[0].name).toBe("a b");
    expect(addView([], "x".repeat(100), "q=1", "1")[0].name).toHaveLength(MAX_NAME);
    let v: ReturnType<typeof addView> = [];
    for (let i = 0; i < MAX_VIEWS + 3; i++) v = addView(v, `n${i}`, `year=${i}`, String(i));
    expect(v).toHaveLength(MAX_VIEWS);
    expect(v[0].name).toBe(`n${MAX_VIEWS + 2}`);
  });
  it("removes by id", () => {
    const v = addView(addView([], "A", "a=1", "1"), "B", "b=1", "2");
    expect(removeView(v, "1").map((x) => x.id)).toEqual(["2"]);
  });
});

describe("suggestName", () => {
  it("joins filter labels or falls back", () => {
    expect(suggestName(["1994", "Insert", "Needed"])).toBe("1994 · Insert · Needed");
    expect(suggestName([])).toBe("Saved view");
  });
});
