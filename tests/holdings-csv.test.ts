import { describe, expect, it } from "vitest";
import { parseCsv, toRecords } from "@/lib/csv";
import { EXPORT_HEADER, holdingsToCsv, mapRecord, normalizeCardNumber, parseRow, recognizedFields, squashHeader, templateCsv, type ExportHolding } from "@/lib/holdings-csv";

const base: ExportHolding = {
  card_slug: "v1-1986-fleer-57-michael-jordan-rc", card_name: "1986 Fleer #57 Michael Jordan RC", year: 1986, set_name: "1986 Fleer", card_number: "57",
  catalog: "mj-hierarchy", condition_type: "graded", grading_company: "PSA", grade: 8, cert_number: "12345678", quantity: 1,
  purchase_price_cents: 45000, acquired_at: "2024-03-15", for_trade: false, is_public: true, notes: "Bought at a show",
};

const read = (csv: string) => {
  const { records, headers } = toRecords(parseCsv(csv), squashHeader);
  return { records: records.map(mapRecord), headers };
};

describe("export", () => {
  it("writes the documented header and one line per holding", () => {
    const rows = parseCsv(holdingsToCsv([base]));
    expect(rows[0]).toEqual([...EXPORT_HEADER]);
    expect(rows[1]).toEqual([base.card_slug, base.card_name, "1986", "1986 Fleer", "57", "mj-hierarchy", "graded", "PSA", "8", "12345678", "1", "450.00", "2024-03-15", "no", "yes", "Bought at a show"]);
  });
  it("neutralizes formulas in notes and names", () => {
    const rows = parseCsv(holdingsToCsv([{ ...base, notes: "=HYPERLINK(\"http://x\")", card_name: "-1 card" }]));
    expect(rows[1][15].startsWith("'=")).toBe(true);
    expect(rows[1][1]).toBe("'-1 card");
  });
  it("leaves raw copies' company, grade and cert blank", () => {
    const rows = parseCsv(holdingsToCsv([{ ...base, condition_type: "raw", grading_company: null, grade: null, cert_number: null, purchase_price_cents: null, acquired_at: null }]));
    expect(rows[1].slice(6, 13)).toEqual(["raw", "", "", "", "1", "", ""]);
  });
});

describe("round trip: what we export, we can read back", () => {
  it("parses an exported row into the same holding", () => {
    const { records } = read(holdingsToCsv([base]));
    const r = parseRow(records[0]);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.row).toMatchObject({ slug: base.card_slug, condition_type: "graded", grading_company: "PSA", grade: 8, cert_number: "12345678", quantity: 1, purchase_price_cents: 45000, acquired_at: "2024-03-15", for_trade: false, is_public: true, notes: "Bought at a show" });
      expect(r.row.warnings).toEqual([]);
    }
  });
  it("the template parses", () => {
    const { records } = read(templateCsv());
    expect(records.map(parseRow).every((r) => r.ok)).toBe(true);
  });
});

describe("headers", () => {
  it("understands common spreadsheet column names", () => {
    expect(squashHeader("Card #")).toBe("cardnumber");
    expect(squashHeader("Purchase Price (USD)")).toBe("purchasepriceusd");
    const { records, headers } = read("Year,Set,Card #,Player,Parallel,Grader,Grade,Qty,Price Paid,Date,Comments\n1986,Fleer,57,Michael Jordan,,PSA,8,2,$450.00,3/15/2024,hi");
    expect(recognizedFields(headers).sort()).toEqual(["company", "date", "grade", "name", "notes", "number", "price", "quantity", "set", "variant", "year"].sort());
    expect(records[0]).toMatchObject({ year: "1986", number: "57", name: "Michael Jordan", company: "PSA", quantity: "2", price: "$450.00", notes: "hi" });
  });
});

describe("parseRow", () => {
  const ok = (f: Parameters<typeof parseRow>[0]) => { const r = parseRow(f); if (!r.ok) throw new Error(r.error); return r.row; };
  const err = (f: Parameters<typeof parseRow>[0]) => { const r = parseRow(f); if (r.ok) throw new Error("expected an error"); return r.error; };

  it("needs a slug, or a year and a card number", () => {
    expect(err({ name: "Michael Jordan" })).toMatch(/slug|year/i);
    expect(err({ year: "1986" })).toMatch(/card number/i);
    expect(ok({ slug: "x" }).slug).toBe("x");
    expect(ok({ year: "1986", number: "#057" }).number).toBe("57");
  });
  it("reads seasons as two candidate years", () => {
    expect(ok({ year: "1996-97", number: "1" }).years).toEqual([1996, 1997]);
    expect(ok({ year: "1996", number: "1" }).years).toEqual([1996]);
    expect(err({ year: "199", number: "1" })).toMatch(/year/i);
    expect(err({ year: "1650", number: "1" })).toMatch(/plausible/);
  });
  it("defaults to a raw copy, and accepts grades in several shapes", () => {
    expect(ok({ slug: "x" })).toMatchObject({ condition_type: "raw", grading_company: null, grade: null, quantity: 1, for_trade: false, is_public: true });
    expect(ok({ slug: "x", grade: "PSA 10" })).toMatchObject({ condition_type: "graded", grading_company: "PSA", grade: 10 });
    expect(ok({ slug: "x", grade: "9.5", company: "Beckett" })).toMatchObject({ grading_company: "BGS", grade: 9.5 });
    expect(ok({ slug: "x", condition: "Raw", grade: "" })).toMatchObject({ condition_type: "raw" });
    expect(ok({ slug: "x", grade: "ungraded" })).toMatchObject({ condition_type: "raw" });
  });
  it("rejects half-specified or impossible grades", () => {
    expect(err({ slug: "x", grade: "10" })).toMatch(/company/);
    expect(err({ slug: "x", company: "PSA" })).toMatch(/grade/);
    expect(err({ slug: "x", condition: "graded" })).toMatch(/company and a grade/);
    expect(err({ slug: "x", company: "ACME", grade: "9" })).toMatch(/Unknown grading company/);
    expect(err({ slug: "x", company: "PSA", grade: "11" })).toMatch(/isn't valid/);
    expect(err({ slug: "x", company: "PSA", grade: "8.3" })).toMatch(/isn't valid/);
    expect(err({ slug: "x", condition: "raw", company: "PSA", grade: "9" })).toMatch(/raw/);
  });
  it("warns instead of failing on a text grade", () => {
    const r = ok({ slug: "x", grade: "NM" });
    expect(r.condition_type).toBe("raw");
    expect(r.warnings[0]).toMatch(/raw/);
  });
  it("validates quantity", () => {
    expect(ok({ slug: "x", quantity: "3" }).quantity).toBe(3);
    for (const q of ["0", "-1", "1.5", "abc", "1000"]) expect(err({ slug: "x", quantity: q })).toMatch(/Quantity/);
  });
  it("reads prices and dates, warning on junk", () => {
    expect(ok({ slug: "x", price: "$1,234.50" }).purchase_price_cents).toBe(123450);
    expect(ok({ slug: "x", price: "0" }).purchase_price_cents).toBe(0);
    const bad = ok({ slug: "x", price: "free", date: "last week" });
    expect(bad.purchase_price_cents).toBeNull();
    expect(bad.acquired_at).toBeNull();
    expect(bad.warnings.length).toBe(2);
    expect(ok({ slug: "x", price: "-5" }).purchase_price_cents).toBeNull();
    expect(ok({ slug: "x", date: "2024-03-15" }).acquired_at).toBe("2024-03-15");
    expect(ok({ slug: "x", date: "3/5/2024" }).acquired_at).toBe("2024-03-05");
    expect(ok({ slug: "x", date: "2024-02-30" }).acquired_at).toBeNull();
  });
  it("reads yes/no flags with sensible defaults", () => {
    expect(ok({ slug: "x", fortrade: "Yes", public: "no" })).toMatchObject({ for_trade: true, is_public: false });
    expect(ok({ slug: "x", public: "" }).is_public).toBe(true);
  });
  it("trims long notes and drops a cert on a raw copy, with warnings", () => {
    const r = ok({ slug: "x", notes: "n".repeat(600), cert: "123" });
    expect(r.notes?.length).toBe(500);
    expect(r.cert_number).toBeNull();
    expect(r.warnings.length).toBe(2);
  });
});

describe("normalizeCardNumber", () => {
  it("strips #, case and leading zeros but keeps letters", () => {
    expect(normalizeCardNumber("#057")).toBe("57");
    expect(normalizeCardNumber(" ps30 ")).toBe("PS30");
    expect(normalizeCardNumber("0")).toBe("0");
    expect(normalizeCardNumber("")).toBeNull();
    expect(normalizeCardNumber(null)).toBeNull();
  });
});
