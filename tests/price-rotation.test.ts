import { describe, expect, it } from "vitest";
import { nextToPrice } from "@/lib/price-rotation";

const card = (id: string, ...dates: string[]) => ({ id, card_prices: dates.map((as_of) => ({ as_of })) });

describe("nextToPrice", () => {
  const cards = [card("fresh", "2026-12-29"), card("never"), card("old", "2026-09-01"), card("mixed", "2026-08-01", "2026-12-01")];
  it("takes never-checked cards first, then the longest wait", () => {
    expect(nextToPrice(cards, 4).map((c) => c.id)).toEqual(["never", "old", "mixed", "fresh"]);
  });
  it("covers the whole list in a week by default", () => {
    expect(nextToPrice(Array.from({ length: 905 }, (_, i) => card(String(i)))).length).toBe(130);
  });
});
