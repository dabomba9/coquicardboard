import { describe, expect, it } from "vitest";
import { countColumns, isGridKey, nextGridIndex } from "@/lib/grid-nav";

// 10 tiles, 4 columns:  0 1 2 3 / 4 5 6 7 / 8 9
describe("nextGridIndex", () => {
  it("moves left/right and stops at the ends", () => {
    expect(nextGridIndex("ArrowRight", 3, 10, 4)).toBe(4);
    expect(nextGridIndex("ArrowLeft", 0, 10, 4)).toBe(0);
    expect(nextGridIndex("ArrowRight", 9, 10, 4)).toBe(9);
  });
  it("moves up/down within the column", () => {
    expect(nextGridIndex("ArrowDown", 1, 10, 4)).toBe(5);
    expect(nextGridIndex("ArrowUp", 5, 10, 4)).toBe(1);
    expect(nextGridIndex("ArrowUp", 2, 10, 4)).toBe(2);
  });
  it("clamps into a short last row, and stays put on it", () => {
    expect(nextGridIndex("ArrowDown", 6, 10, 4)).toBe(9); // col 2 has no tile below, go to last
    expect(nextGridIndex("ArrowDown", 9, 10, 4)).toBe(9);
    expect(nextGridIndex("ArrowDown", 8, 10, 4)).toBe(8);
  });
  it("Home/End and empty grids", () => {
    expect(nextGridIndex("Home", 6, 10, 4)).toBe(0);
    expect(nextGridIndex("End", 2, 10, 4)).toBe(9);
    expect(nextGridIndex("ArrowDown", 0, 0, 4)).toBe(0);
  });
  it("single column behaves like a list", () => {
    expect(nextGridIndex("ArrowDown", 1, 3, 1)).toBe(2);
    expect(nextGridIndex("ArrowUp", 1, 3, 1)).toBe(0);
  });
});

describe("countColumns / isGridKey", () => {
  it("counts tiles sharing the first row's top", () => {
    expect(countColumns([100, 100, 101, 100, 400, 400])).toBe(4);
    expect(countColumns([100, 400])).toBe(1);
    expect(countColumns([])).toBe(1);
  });
  it("recognises grid keys only", () => {
    expect(isGridKey("ArrowUp")).toBe(true);
    expect(isGridKey("a")).toBe(false);
  });
});
