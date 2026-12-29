import { describe, expect, it } from "vitest";
import { pctLabel, shareSummary } from "@/lib/share-summary";
import type { Facet } from "@/lib/vault-filter";

const f = (label: string, owned: number, total: number): Facet => ({ label, manufacturer: label === "Collected" ? "" : label, owned, total, pct: total ? (owned / total) * 100 : 0 });

describe("pctLabel", () => {
  it("scales precision to the size of the share", () => {
    expect(pctLabel(0, 100)).toBe("0%");
    expect(pctLabel(3, 12114)).toBe("<0.1%");
    expect(pctLabel(34, 1000)).toBe("3.4%");
    expect(pctLabel(270, 1000)).toBe("27%");
    expect(pctLabel(5, 0)).toBe("0%");
  });
});

describe("shareSummary", () => {
  const facets = [f("Collected", 5, 100), f("Fleer", 0, 20), f("Topps", 2, 30), f("Upper Deck", 3, 50), f("Hoops", 3, 10)];
  it("takes the overall row and only brands with cards, biggest first (ties by name)", () => {
    const s = shareSummary(facets)!;
    expect(s.owned).toBe(5);
    expect(s.total).toBe(100);
    expect(s.pctLabel).toBe("5.0%");
    expect(s.brands.map((b) => b.label)).toEqual(["Hoops", "Upper Deck", "Topps"]);
  });
  it("honours an owned override and a brand cap", () => {
    const s = shareSummary(facets, 7, 2)!;
    expect(s.owned).toBe(7);
    expect(s.brands).toHaveLength(2);
  });
  it("is null with no facets or an empty vault", () => {
    expect(shareSummary([])).toBeNull();
    expect(shareSummary([f("Collected", 0, 0)])).toBeNull();
  });
});
