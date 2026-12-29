import { describe, it, expect } from "vitest";
import { chartDateLabel, historyCoverage, portfolioChange, spansYears, valuePortfolioSeries, type PriceHistoryRow } from "@/lib/portfolio";
import type { Holding } from "@/lib/types";

function h(card_id: string, extra: Partial<Holding> = {}): Holding {
  return {
    id: "h", user_id: "u", card_id,
    condition_type: "raw", grading_company: null, grade: null, cert_number: null,
    quantity: 1, purchase_price_cents: null, purchase_currency: "USD",
    acquired_at: null, for_trade: false, is_public: true, notes: null, ...extra,
  };
}

const rows: PriceHistoryRow[] = [
  { card_id: "a", grade_key: "raw", value_cents: 100, recorded_on: "2026-01-01" },
  { card_id: "a", grade_key: "raw", value_cents: 200, recorded_on: "2026-02-01" },
  { card_id: "a", grade_key: "PSA10", value_cents: 1000, recorded_on: "2026-01-01" },
  { card_id: "a", grade_key: "PSA10", value_cents: 2000, recorded_on: "2026-02-01" },
];

describe("valuePortfolioSeries", () => {
  it("returns sorted dates with summed value", () => {
    const s = valuePortfolioSeries([h("a")], rows);
    expect(s.map((p) => p.date)).toEqual(["2026-01-01", "2026-02-01"]);
    expect(s.map((p) => p.value)).toEqual([100, 200]);
  });

  it("uses grade-matched series for graded holdings", () => {
    const s = valuePortfolioSeries(
      [h("a", { condition_type: "graded", grading_company: "PSA", grade: 10 })],
      rows
    );
    expect(s.map((p) => p.value)).toEqual([1000, 2000]);
  });

  it("falls back to raw when grade series missing", () => {
    const s = valuePortfolioSeries(
      [h("a", { condition_type: "graded", grading_company: "BGS", grade: 9.5 })],
      rows
    );
    expect(s.map((p) => p.value)).toEqual([100, 200]); // BGS9.5 absent → raw
  });

  it("multiplies by quantity and sums across holdings", () => {
    const s = valuePortfolioSeries([h("a", { quantity: 2 }), h("a")], rows);
    expect(s.map((p) => p.value)).toEqual([300, 600]); // 100*2 + 100*1
  });

  it("empty when no holdings", () => {
    expect(valuePortfolioSeries([], rows)).toEqual([]);
  });
});

describe("valuePortfolioSeries with sparse history", () => {
  it("carries a card's last known price forward instead of counting it as $0", () => {
    const sparse: PriceHistoryRow[] = [
      { card_id: "a", grade_key: "raw", value_cents: 100, recorded_on: "2026-06-02" },
      { card_id: "b", grade_key: "raw", value_cents: 500, recorded_on: "2026-06-02" },
      { card_id: "a", grade_key: "raw", value_cents: 120, recorded_on: "2026-10-19" }, // only a re-priced
    ];
    const s = valuePortfolioSeries([h("a"), h("b")], sparse);
    expect(s).toEqual([{ date: "2026-06-02", value: 600 }, { date: "2026-10-19", value: 620 }]);
  });
  it("counts a card as $0 only before its first price", () => {
    const late: PriceHistoryRow[] = [
      { card_id: "a", grade_key: "raw", value_cents: 100, recorded_on: "2026-06-02" },
      { card_id: "b", grade_key: "raw", value_cents: 500, recorded_on: "2026-07-01" },
    ];
    expect(valuePortfolioSeries([h("a"), h("b")], late).map((p) => p.value)).toEqual([100, 600]);
  });
  it("prefers the graded series' last known value, then raw", () => {
    const mixed: PriceHistoryRow[] = [
      { card_id: "a", grade_key: "PSA10", value_cents: 1000, recorded_on: "2026-01-01" },
      { card_id: "a", grade_key: "raw", value_cents: 100, recorded_on: "2026-01-01" },
      { card_id: "a", grade_key: "raw", value_cents: 150, recorded_on: "2026-02-01" },
    ];
    const s = valuePortfolioSeries([h("a", { condition_type: "graded", grading_company: "PSA", grade: 10 })], mixed);
    expect(s.map((p) => p.value)).toEqual([1000, 1000]);
  });
});

describe("portfolioChange", () => {
  it("compares the first valued point with the latest", () => {
    expect(portfolioChange([{ date: "2026-06-02", value: 0 }, { date: "2026-06-15", value: 1000 }, { date: "2026-12-03", value: 1250 }])).toEqual({
      since: "2026-06-15", from: 1000, to: 1250, delta: 250, pct: 0.25,
    });
  });
  it("handles losses", () => {
    expect(portfolioChange([{ date: "a", value: 200 }, { date: "b", value: 150 }])).toMatchObject({ delta: -50, pct: -0.25 });
  });
  it("is null with fewer than two usable points", () => {
    expect(portfolioChange([])).toBeNull();
    expect(portfolioChange([{ date: "a", value: 100 }])).toBeNull();
    expect(portfolioChange([{ date: "a", value: 0 }, { date: "b", value: 0 }])).toBeNull();
    expect(portfolioChange([{ date: "a", value: 0 }, { date: "b", value: 100 }])).toBeNull();
  });
});

describe("historyCoverage", () => {
  it("counts distinct owned cards that have any history", () => {
    expect(historyCoverage(["a", "b", "b", "c"], [{ card_id: "a" }, { card_id: "a" }, { card_id: "z" }])).toEqual({ covered: 1, total: 3 });
    expect(historyCoverage([], [])).toEqual({ covered: 0, total: 0 });
  });
});

describe("chart date labels", () => {
  it("shows month and day, adding the year only when the chart spans years", () => {
    expect(chartDateLabel("2026-06-02", false)).toBe("Jun 2");
    expect(chartDateLabel("2025-12-31", true)).toBe("Dec 31 '25");
    expect(spansYears(["2026-01-01", "2026-12-03"])).toBe(false);
    expect(spansYears(["2025-12-31", "2026-01-01"])).toBe(true);
  });
});
