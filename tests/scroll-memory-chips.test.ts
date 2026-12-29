import { describe, expect, it } from "vitest";
import { saveScroll, takeScroll, SCROLL_MAX_AGE_MS, type ScrollStore } from "@/lib/scroll-memory";
import { activeFilterChips, parseVaultParams } from "@/lib/vault-filter";

function memStore(): ScrollStore {
  const m = new Map<string, string>();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => void m.set(k, v), removeItem: (k) => void m.delete(k) };
}

describe("scroll memory", () => {
  it("returns the saved offset once", () => {
    const s = memStore();
    saveScroll(s, "/vault?page=2", 1234.6, 1000);
    expect(takeScroll(s, "/vault?page=2", 2000)).toBe(1235);
    expect(takeScroll(s, "/vault?page=2", 2000)).toBeNull();
  });
  it("ignores stale, zero and corrupt entries", () => {
    const s = memStore();
    saveScroll(s, "a", 500, 0);
    expect(takeScroll(s, "a", SCROLL_MAX_AGE_MS + 1)).toBeNull();
    saveScroll(s, "b", 0, 0);
    expect(takeScroll(s, "b", 1)).toBeNull();
    s.setItem("cc-scroll:c", "not json");
    expect(takeScroll(s, "c", 1)).toBeNull();
  });
  it("keeps separate positions per URL", () => {
    const s = memStore();
    saveScroll(s, "/vault", 100, 0);
    saveScroll(s, "/kobe-vault", 900, 0);
    expect(takeScroll(s, "/kobe-vault", 1)).toBe(900);
    expect(takeScroll(s, "/vault", 1)).toBe(100);
  });
});

describe("activeFilterChips", () => {
  it("is empty with no filters (sort and page are not filters)", () => {
    expect(activeFilterChips(parseVaultParams({ sort: "name", page: "3" }))).toEqual([]);
  });
  it("lists each active filter with the override that clears it", () => {
    const chips = activeFilterChips(parseVaultParams({ q: "rookie", type: "Insert", year: "1994", ownership: "needed", img: "1", manufacturer: "Fleer" }));
    expect(chips.map((c) => c.label)).toEqual(["“rookie”", "Fleer", "Insert", "1994", "Needed", "Has image"]);
    expect(chips.map((c) => c.clear)).toEqual([{ q: null }, { manufacturer: null }, { type: null }, { year: null }, { ownership: null }, { img: null }]);
  });
});

import { vaultCacheSegment, vaultSegmentParams } from "@/lib/vault-filter";

describe("vaultSegmentParams", () => {
  it("accepts the segment decoded or still percent-encoded", () => {
    const seg = vaultCacheSegment("?year=1990&type=Promo%2FPrototype&page=2")!;
    const want = { year: "1990", type: "Promo/Prototype", page: "2" };
    expect(vaultSegmentParams(seg)).toEqual(want);
    expect(vaultSegmentParams(decodeURIComponent(seg))).toEqual(want);
  });
  it("handles a single param and the unfiltered view", () => {
    expect(vaultSegmentParams("year%3D1990")).toEqual({ year: "1990" });
    expect(vaultSegmentParams("page%3D2")).toEqual({ page: "2" });
    expect(vaultSegmentParams("all")).toEqual({});
  });
});
