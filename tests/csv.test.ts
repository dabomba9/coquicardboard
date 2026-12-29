import { describe, expect, it } from "vitest";
import { csvCell, neutralizeFormula, parseCsv, toCsv, toRecords } from "@/lib/csv";

describe("parseCsv", () => {
  it("reads plain rows, CRLF and LF, and ignores blank lines and a trailing newline", () => {
    expect(parseCsv("a,b\r\n1,2\n\n3,4\n")).toEqual([["a", "b"], ["1", "2"], ["3", "4"]]);
  });
  it("handles quotes, doubled quotes, and commas/newlines inside quotes", () => {
    expect(parseCsv('name,note\n"Jordan, Michael","said ""hi""\nthere"\n')).toEqual([["name", "note"], ["Jordan, Michael", 'said "hi"\nthere']]);
  });
  it("strips a BOM and keeps empty cells", () => {
    expect(parseCsv("\uFEFFa,b,c\n1,,3")).toEqual([["a", "b", "c"], ["1", "", "3"]]);
  });
  it("keeps a final row with no trailing newline, and an empty trailing cell", () => {
    expect(parseCsv("a,b\n1,")).toEqual([["a", "b"], ["1", ""]]);
  });
  it("returns nothing for empty input", () => {
    expect(parseCsv("")).toEqual([]);
    expect(parseCsv("\n\n")).toEqual([]);
  });
  it("survives an unterminated quote without hanging", () => {
    expect(parseCsv('a,b\n"oops,1')).toEqual([["a", "b"], ["oops,1"]]);
  });
});

describe("toCsv (original behaviour, still used by the collection grid)", () => {
  it("builds a header + rows with CRLF and no trailing newline", () => {
    expect(toCsv(["A", "B"], [[1, 2], [3, 4]])).toBe("A,B\r\n1,2\r\n3,4");
  });
  it("quotes fields with commas, quotes, or newlines", () => {
    expect(toCsv(["name"], [["Smith, John"]])).toBe('name\r\n"Smith, John"');
    expect(toCsv(["q"], [['a "quote"']])).toBe('q\r\n"a ""quote"""');
    expect(toCsv(["n"], [["line1\nline2"]])).toBe('n\r\n"line1\nline2"');
  });
  it("renders null/undefined as empty fields", () => {
    expect(toCsv(["a", "b"], [[null, "x"]])).toBe("a,b\r\n,x");
  });
});

describe("writing", () => {
  it("quotes only when needed and doubles quotes", () => {
    expect(csvCell("plain")).toBe("plain");
    expect(csvCell('a,"b"')).toBe('"a,""b"""');
    expect(csvCell("line\nbreak")).toBe('"line\nbreak"');
    expect(csvCell(null)).toBe("");
    expect(csvCell(7)).toBe("7");
    expect(csvCell(true)).toBe("true");
  });
  it("neutralizes spreadsheet formulas in text cells only", () => {
    expect(neutralizeFormula("=SUM(A1)")).toBe("'=SUM(A1)");
    expect(neutralizeFormula("+1")).toBe("'+1");
    expect(neutralizeFormula("-2")).toBe("'-2");
    expect(neutralizeFormula("@cmd")).toBe("'@cmd");
    expect(neutralizeFormula("normal")).toBe("normal");
    expect(csvCell("=1+1", true)).toBe("'=1+1");
    expect(csvCell("=1+1")).toBe("=1+1");
    expect(csvCell(-5)).toBe("-5"); // numbers are never touched
  });
  it("round-trips through parseCsv", () => {
    const rows = [["Jordan, Michael", 'He said "wow"', 3, null], ["x", "line\none", 0, true]];
    const csv = toCsv(["a", "b", "c", "d"], rows, new Set([0, 1]));
    expect(parseCsv(csv)).toEqual([["a", "b", "c", "d"], ["Jordan, Michael", 'He said "wow"', "3", ""], ["x", "line\none", "0", "true"]]);
  });
});

describe("toRecords", () => {
  it("keys cells by normalized header, trims, pads short rows and keeps the first of duplicate headers", () => {
    const { headers, records } = toRecords(parseCsv("Year, Card #,year\n1986, 57\n"), (h) => h.trim().toLowerCase());
    expect(headers).toEqual(["year", "card #", "year"]);
    expect(records).toEqual([{ year: "1986", "card #": "57" }]);
  });
});
