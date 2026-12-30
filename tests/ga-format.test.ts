import { describe, it, expect } from "vitest";
import { formatDuration, gaDateLabel, groupBySection, parseRows, pctChange, sectionOf } from "@/lib/ga-format";

describe("ga-format", () => {
  it("parses GA rows into dims and numeric metrics", () => {
    const rows = parseRows({ rows: [{ dimensionValues: [{ value: "/a" }], metricValues: [{ value: "12" }, { value: "x" }] }] });
    expect(rows).toEqual([{ dims: ["/a"], mets: [12, 0] }]);
    expect(parseRows(undefined)).toEqual([]);
  });

  it("maps paths to sections, including the /anon CDN rewrite", () => {
    expect(sectionOf("/")).toBe("Home");
    expect(sectionOf("/brady-hierarchy")).toBe("Brady Hierarchy");
    expect(sectionOf("/cards/brady-2000-bowman-236")).toBe("Card pages");
    expect(sectionOf("/anon/v1/mamba-hierarchy")).toBe("Mamba Hierarchy");
    expect(sectionOf("/something-new?x=1")).toBe("/something-new");
  });

  it("groups page rows by section, biggest first", () => {
    const g = groupBySection([
      { dims: ["/cards/a"], mets: [5, 2] },
      { dims: ["/cards/b"], mets: [4, 1] },
      { dims: ["/brady-hierarchy"], mets: [20, 9] },
    ]);
    expect(g[0]).toEqual({ section: "Brady Hierarchy", views: 20, users: 9 });
    expect(g[1]).toEqual({ section: "Card pages", views: 9, users: 3 });
  });

  it("formats dates, durations and changes", () => {
    expect(gaDateLabel("20261229")).toBe("Dec 29");
    expect(gaDateLabel("bad")).toBe("bad");
    expect(formatDuration(125)).toBe("2m 05s");
    expect(pctChange(150, 100)).toBe(50);
    expect(pctChange(5, 0)).toBeNull();
  });
});

import { niceTicks, shareLabel } from "@/lib/ga-format";
describe("chart helpers", () => {
  it("builds nice y-axis ticks", () => {
    expect(niceTicks(111)).toEqual({ max: 150, ticks: [0, 50, 100, 150] });
    expect(niceTicks(0).ticks[0]).toBe(0);
    expect(niceTicks(9).max).toBeGreaterThanOrEqual(9);
  });
  it("labels shares", () => {
    expect(shareLabel(50, 200)).toBe("25%");
    expect(shareLabel(1, 1000)).toBe("<1%");
    expect(shareLabel(0, 0)).toBe("0%");
  });
});
