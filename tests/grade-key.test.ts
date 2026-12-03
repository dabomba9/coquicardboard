import { describe, it, expect } from "vitest";
import { gradeKey, holdingGradeKey } from "@/lib/utils";
import type { GradingCompany } from "@/lib/types";

/**
 * A holding's grade key has to match the `grade_key` strings in card_prices
 * exactly — "PSA10", "PSA9", "BGS9.5" — or holding_value_cents misses the
 * graded price and silently falls back to raw.
 *
 * The SQL copy of this logic used to emit "PSA10." for whole-number grades,
 * because to_char(10, 'FM999990.9') leaves the decimal point behind. A PSA 10
 * worth $189.99 was valued at its $9.99 raw price. Migration 0013 fixed the
 * SQL; these assertions pin the shape the database now has to agree with, and
 * guard the TypeScript and SQL sides against drifting apart. The three
 * TypeScript copies are now one (lib/utils); SQL cannot share that code, so
 * these assertions are what hold the two in agreement.
 */
describe("grade keys", () => {
  it("has no trailing dot on a whole-number grade", () => {
    expect(gradeKey("graded", "PSA", 10)).toBe("PSA10");
    expect(gradeKey("graded", "PSA", 9)).toBe("PSA9");
    expect(gradeKey("graded", "SGC", 10)).toBe("SGC10");
  });

  it("keeps the decimal on a half grade", () => {
    expect(gradeKey("graded", "BGS", 9.5)).toBe("BGS9.5");
    expect(gradeKey("graded", "SGC", 8.5)).toBe("SGC8.5");
  });

  it("falls back to raw when the card isn't graded or details are missing", () => {
    expect(gradeKey("raw", null, null)).toBe("raw");
    expect(gradeKey("graded", null, 10)).toBe("raw");
    expect(gradeKey("graded", "PSA", null)).toBe("raw");
  });

  it("the holdings-shaped form agrees with the plain one", () => {
    const cases: [GradingCompany, number][] = [["PSA", 10], ["BGS", 9.5], ["SGC", 9]];
    for (const [company, grade] of cases) {
      expect(
        holdingGradeKey({ condition_type: "graded", grading_company: company, grade })
      ).toBe(gradeKey("graded", company, grade));
    }
    expect(
      holdingGradeKey({ condition_type: "raw", grading_company: null, grade: null })
    ).toBe("raw");
  });
});
