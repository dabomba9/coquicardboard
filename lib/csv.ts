// Small, dependency-free CSV reader/writer (RFC 4180): quoted fields, doubled quotes, commas and
// newlines inside quotes, CRLF or LF, and a leading BOM (Excel writes one).

/** Parse CSV text into rows of cells. Blank lines are skipped; a trailing newline is fine. */
export function parseCsv(text: string): string[][] {
  const src = text.charCodeAt(0) === 0xfeff ? text.slice(1) : text;
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;
  let sawAny = false; // the current row has content (so a lone "," still counts)

  const endCell = () => { row.push(cell); cell = ""; };
  const endRow = () => {
    endCell();
    if (sawAny && !(row.length === 1 && row[0].trim() === "")) rows.push(row);
    row = [];
    sawAny = false;
  };

  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else cell += ch;
      continue;
    }
    if (ch === '"') { inQuotes = true; sawAny = true; }
    else if (ch === ",") { endCell(); sawAny = true; }
    else if (ch === "\r") { if (src[i + 1] === "\n") i++; endRow(); }
    else if (ch === "\n") endRow();
    else { cell += ch; sawAny = true; }
  }
  if (sawAny || cell !== "" || row.length) endRow();
  return rows;
}

/**
 * Cells a spreadsheet would run as a formula ("=", "+", "-", "@", tab, CR at the start) get a leading
 * apostrophe, so an exported name or note can't execute when the file is opened in Excel or Sheets.
 */
export function neutralizeFormula(s: string): string {
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

/** One cell, quoted only when it needs to be. Pass `text: true` for user-supplied strings. */
export function csvCell(value: string | number | boolean | null | undefined, text = false): string {
  if (value == null) return "";
  let s = typeof value === "string" ? (text ? neutralizeFormula(value) : value) : String(value);
  if (/[",\r\n]/.test(s)) s = `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function toCsv(header: string[], rows: (string | number | boolean | null | undefined)[][], textCols: ReadonlySet<number> = new Set()): string {
  const lines = [header.map((h) => csvCell(h)).join(",")];
  for (const r of rows) lines.push(r.map((v, i) => csvCell(v, textCols.has(i))).join(","));
  return lines.join("\r\n"); // no trailing newline: the collection grid's existing export relies on this
}

/** Rows → records keyed by the (already normalized) header. Extra cells are ignored; short rows pad with "". */
export function toRecords(rows: string[][], normalizeHeader: (h: string) => string): { headers: string[]; records: Record<string, string>[] } {
  if (rows.length === 0) return { headers: [], records: [] };
  const headers = rows[0].map(normalizeHeader);
  const records = rows.slice(1).map((r) => {
    const rec: Record<string, string> = {};
    headers.forEach((h, i) => { if (h && !(h in rec)) rec[h] = (r[i] ?? "").trim(); });
    return rec;
  });
  return { headers, records };
}
