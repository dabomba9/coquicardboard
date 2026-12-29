// Collection CSV: the export format and the lenient reader for imports. Pure; the server code that
// talks to the database lives in lib/actions/import.ts and app/api/export/collection/route.ts.
import { toCsv } from "@/lib/csv";

export const EXPORT_HEADER = [
  "card_slug", "card_name", "year", "set", "card_number", "catalog", "condition", "grading_company", "grade",
  "cert_number", "quantity", "purchase_price_usd", "acquired_at", "for_trade", "public", "notes",
] as const;

// Free-text columns a spreadsheet could try to run as a formula.
const TEXT_COLS = new Set([0, 1, 3, 4, 5, 9, 15]);

export type ExportHolding = {
  card_slug: string; card_name: string; year: number | null; set_name: string | null; card_number: string | null;
  catalog: string | null; condition_type: string; grading_company: string | null; grade: number | null; cert_number: string | null;
  quantity: number; purchase_price_cents: number | null; acquired_at: string | null; for_trade: boolean; is_public: boolean; notes: string | null;
};

export function holdingsToCsv(rows: ExportHolding[]): string {
  return toCsv(
    [...EXPORT_HEADER],
    rows.map((h) => [
      h.card_slug, h.card_name, h.year, h.set_name, h.card_number, h.catalog, h.condition_type, h.grading_company, h.grade,
      h.cert_number, h.quantity, h.purchase_price_cents != null ? (h.purchase_price_cents / 100).toFixed(2) : null,
      h.acquired_at, h.for_trade ? "yes" : "no", h.is_public ? "yes" : "no", h.notes,
    ]),
    TEXT_COLS
  );
}

/** A blank template with one example row, so people can see the shape (and the column names the reader knows). */
export function templateCsv(): string {
  return toCsv(
    ["year", "set", "card_number", "name", "variant", "grading_company", "grade", "quantity", "purchase_price_usd", "acquired_at", "notes"],
    [
      [1986, "Fleer", "57", "Michael Jordan", "", "PSA", 8, 1, "450.00", "2024-03-15", "Bought at a show"],
      [1996, "Topps Chrome", "138", "Kobe Bryant", "Refractor", "", "", 1, "", "", ""],
    ]
  );
}

// ---------------------------------------------------------------------------------------------
// Reading

export type ImportField =
  | "slug" | "name" | "year" | "set" | "number" | "variant" | "condition" | "company" | "grade" | "cert"
  | "quantity" | "price" | "date" | "fortrade" | "public" | "notes" | "catalog";

const ALIASES: Record<ImportField, string[]> = {
  slug: ["cardslug", "slug"],
  name: ["cardname", "name", "player", "description", "title", "card"],
  year: ["year", "season"],
  set: ["set", "setname", "product", "series"],
  number: ["cardnumber", "number", "no", "cardno", "cardnum", "num"],
  variant: ["variant", "parallel", "insert", "subset", "version", "variation"],
  condition: ["condition", "conditiontype", "type"],
  company: ["gradingcompany", "grader", "company", "gradedby", "gradingco"],
  grade: ["grade", "gradevalue"],
  cert: ["certnumber", "cert", "certificate", "certno", "certificatenumber"],
  quantity: ["quantity", "qty", "count", "copies"],
  price: ["purchasepriceusd", "purchaseprice", "price", "cost", "paid", "pricepaid"],
  date: ["acquiredat", "acquired", "date", "purchasedate", "dateacquired"],
  fortrade: ["fortrade", "trade", "tradable", "tradeable"],
  public: ["public", "ispublic", "visible"],
  notes: ["notes", "note", "comments", "comment"],
  catalog: ["catalog"],
};

const HEADER_TO_FIELD: Record<string, ImportField> = {};
for (const [field, names] of Object.entries(ALIASES) as [ImportField, string[]][]) for (const n of names) HEADER_TO_FIELD[n] = field;

/** "Card #" → "cardnumber", "Purchase Price (USD)" → "purchasepriceusd". Used as the CSV header normalizer. */
export function squashHeader(h: string): string {
  return h.toLowerCase().replace(/#/g, "number").replace(/[^a-z0-9]/g, "");
}

/** Records keyed by squashed header → records keyed by field name (the first column for a field wins). */
export function mapRecord(rec: Record<string, string>): Partial<Record<ImportField, string>> {
  const out: Partial<Record<ImportField, string>> = {};
  for (const [k, v] of Object.entries(rec)) {
    const f = HEADER_TO_FIELD[k];
    if (f && out[f] === undefined) out[f] = v;
  }
  return out;
}

/** Which fields a header row maps to, in order, for telling the user what was understood. */
export function recognizedFields(squashedHeaders: string[]): ImportField[] {
  const seen = new Set<ImportField>();
  for (const h of squashedHeaders) { const f = HEADER_TO_FIELD[h]; if (f) seen.add(f); }
  return [...seen];
}

export type ParsedRow = {
  slug: string | null;
  name: string;
  set: string;
  variant: string;
  years: number[]; // [] when absent; two entries for a season like 1996-97
  number: string | null; // normalized
  condition_type: "raw" | "graded";
  grading_company: "PSA" | "BGS" | "SGC" | null;
  grade: number | null;
  cert_number: string | null;
  quantity: number;
  purchase_price_cents: number | null;
  acquired_at: string | null;
  for_trade: boolean;
  is_public: boolean;
  notes: string | null;
  warnings: string[];
};

export type RowResult = { ok: true; row: ParsedRow } | { ok: false; error: string };

export function normalizeCardNumber(s: string | null | undefined): string | null {
  const t = (s ?? "").trim().replace(/^#/, "").trim().toUpperCase();
  if (!t) return null;
  return t.replace(/^0+(?=\d)/, "");
}

const COMPANIES: Record<string, "PSA" | "BGS" | "SGC"> = { PSA: "PSA", BGS: "BGS", BECKETT: "BGS", SGC: "SGC" };

function parseYears(raw: string): { years: number[]; error?: string } {
  const t = raw.trim();
  if (!t) return { years: [] };
  const season = t.match(/^(\d{4})\s*[-–/]\s*(\d{2}|\d{4})$/);
  if (season) {
    const y = parseInt(season[1], 10);
    return y >= 1800 && y <= 2100 ? { years: [y, y + 1] } : { years: [], error: `Year "${t}" isn't a plausible year.` };
  }
  if (/^\d{4}$/.test(t)) {
    const y = parseInt(t, 10);
    return y >= 1800 && y <= 2100 ? { years: [y] } : { years: [], error: `Year "${t}" isn't a plausible year.` };
  }
  return { years: [], error: `Couldn't read the year "${t}".` };
}

function parseBool(raw: string | undefined, whenBlank: boolean): boolean {
  const t = (raw ?? "").trim().toLowerCase();
  if (!t) return whenBlank;
  return ["yes", "y", "true", "1", "x", "t"].includes(t);
}

function parseDate(raw: string): string | null {
  const t = raw.trim();
  if (!t) return null;
  let y: number, m: number, d: number;
  let mt = t.match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})$/);
  if (mt) { y = +mt[1]; m = +mt[2]; d = +mt[3]; }
  else if ((mt = t.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) { m = +mt[1]; d = +mt[2]; y = +mt[3]; } // US order
  else return null;
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m - 1 || dt.getUTCDate() !== d) return null;
  return `${String(y).padStart(4, "0")}-${String(m).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
}

export function parseRow(f: Partial<Record<ImportField, string>>): RowResult {
  const warnings: string[] = [];
  const slug = (f.slug ?? "").trim() || null;
  const yr = parseYears(f.year ?? "");
  if (yr.error) return { ok: false, error: yr.error };
  const number = normalizeCardNumber(f.number);
  if (!slug && !(yr.years.length && number)) {
    return { ok: false, error: "Needs a card_slug, or both a year and a card number, to find the card." };
  }

  // Condition: raw, or graded (company + grade). The grade cell may say "PSA 10".
  const condRaw = (f.condition ?? "").trim().toLowerCase();
  const gradeCell = (f.grade ?? "").trim();
  const companyCell = (f.company ?? "").trim().toUpperCase().replace(/[^A-Z]/g, "");
  let company: "PSA" | "BGS" | "SGC" | null = companyCell ? COMPANIES[companyCell] ?? null : null;
  if (companyCell && !company) return { ok: false, error: `Unknown grading company "${f.company}". Use PSA, BGS or SGC.` };
  let grade: number | null = null;
  if (gradeCell) {
    const m = gradeCell.match(/^(?:(psa|bgs|sgc|beckett)\s*)?(\d{1,2}(?:\.\d)?)$/i);
    if (m) {
      if (m[1]) company = COMPANIES[m[1].toUpperCase()] ?? company;
      grade = parseFloat(m[2]);
    } else if (/^(raw|ungraded|none|n\/a|-)$/i.test(gradeCell)) {
      // explicit "raw" in the grade column
    } else {
      warnings.push(`Grade "${gradeCell}" wasn't a number, so this copy was recorded as raw.`);
    }
  }
  const wantsGraded = condRaw === "graded" || grade != null || company != null;
  let condition_type: "raw" | "graded" = "raw";
  if (condRaw === "raw" || condRaw === "ungraded") {
    if (grade != null || company != null) return { ok: false, error: "The row says raw but also has a grading company or grade." };
  } else if (wantsGraded) {
    if (!company || grade == null) return { ok: false, error: "Graded copies need both a grading company and a grade." };
    if (grade < 1 || grade > 10 || (grade * 2) % 1 !== 0) return { ok: false, error: `Grade ${grade} isn't valid (1 to 10, in half points).` };
    condition_type = "graded";
  }

  let quantity = 1;
  if ((f.quantity ?? "").trim()) {
    const q = Number((f.quantity ?? "").trim());
    if (!Number.isInteger(q) || q < 1 || q > 999) return { ok: false, error: `Quantity "${f.quantity}" must be a whole number from 1 to 999.` };
    quantity = q;
  }

  let purchase_price_cents: number | null = null;
  const priceRaw = (f.price ?? "").replace(/[$,\s]/g, "");
  if (priceRaw) {
    const p = Number(priceRaw);
    if (Number.isFinite(p) && p >= 0 && p < 10_000_000) purchase_price_cents = Math.round(p * 100);
    else warnings.push(`Price "${f.price}" couldn't be read and was left blank.`);
  }

  let acquired_at: string | null = null;
  if ((f.date ?? "").trim()) {
    acquired_at = parseDate(f.date ?? "");
    if (!acquired_at) warnings.push(`Date "${f.date}" couldn't be read (use YYYY-MM-DD) and was left blank.`);
  }

  let notes = (f.notes ?? "").trim() || null;
  if (notes && notes.length > 500) { notes = notes.slice(0, 500); warnings.push("Notes were cut to 500 characters."); }
  let cert = (f.cert ?? "").trim() || null;
  if (cert && cert.length > 40) { cert = cert.slice(0, 40); warnings.push("Cert number was cut to 40 characters."); }
  if (cert && condition_type === "raw") { warnings.push("Cert number ignored on a raw copy."); cert = null; }

  return {
    ok: true,
    row: {
      slug, name: (f.name ?? "").trim(), set: (f.set ?? "").trim(), variant: (f.variant ?? "").trim(),
      years: yr.years, number, condition_type,
      grading_company: condition_type === "graded" ? company : null,
      grade: condition_type === "graded" ? grade : null,
      cert_number: cert, quantity, purchase_price_cents, acquired_at,
      for_trade: parseBool(f.fortrade, false), is_public: parseBool(f.public, true),
      notes, warnings,
    },
  };
}
