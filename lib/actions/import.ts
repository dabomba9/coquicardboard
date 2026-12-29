"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { parseCsv, toRecords } from "@/lib/csv";
import { mapRecord, parseRow, recognizedFields, squashHeader, type ImportField, type ParsedRow } from "@/lib/holdings-csv";
import { matchCandidates, type Candidate } from "@/lib/card-match";
import { MAX_IMPORT_BYTES, MAX_IMPORT_ROWS } from "@/lib/import-limits";


export type PreviewStatus = "ready" | "duplicate" | "ambiguous" | "not_found" | "error";

export type PreviewRow = {
  line: number; // line in the file (header is line 1)
  status: PreviewStatus;
  label: string; // what the row said, for display
  card?: { id: string; slug: string; name: string };
  message?: string; // why it isn't ready
  options?: { slug: string; name: string }[]; // ambiguous matches
  warnings: string[];
  holding?: HoldingInput; // present when status is "ready" (or "duplicate", for the record)
};

export type HoldingInput = {
  card_id: string; condition_type: "raw" | "graded"; grading_company: "PSA" | "BGS" | "SGC" | null; grade: number | null;
  cert_number: string | null; quantity: number; purchase_price_cents: number | null; acquired_at: string | null;
  for_trade: boolean; is_public: boolean; notes: string | null;
};

export type Preview =
  | { ok: false; error: string }
  | { ok: true; understood: ImportField[]; rows: PreviewRow[]; counts: Record<PreviewStatus, number> };

const dupKey = (h: { card_id: string; condition_type: string; grading_company: string | null; grade: number | null; cert_number: string | null }) =>
  `${h.card_id}|${h.condition_type}|${h.grading_company ?? ""}|${h.grade ?? ""}|${h.cert_number ?? ""}`;

const label = (r: ParsedRow) =>
  r.slug ?? ([r.years.join("/"), r.set, r.number ? `#${r.number}` : "", r.name, r.variant].filter(Boolean).join(" ") || "(blank)");

type Cat = { id: string; slug: string; name: string; year: number | null; card_number: string | null; catalog: string | null; sets: { name: string } | null };
const toCandidate = (c: Cat): Candidate => ({ id: c.id, slug: c.slug, name: c.name, set_name: c.sets?.name ?? null, catalog: c.catalog, year: c.year, card_number: c.card_number });

/** Reads the uploaded CSV, finds each card and checks each row. Writes nothing. */
export async function previewImport(csvText: string): Promise<Preview> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to import a collection." };
  if (typeof csvText !== "string" || csvText.length === 0) return { ok: false, error: "That file is empty." };
  if (csvText.length > MAX_IMPORT_BYTES) return { ok: false, error: "That file is too large. Split it into files of under about 2,000 rows." };

  const { headers, records } = toRecords(parseCsv(csvText), squashHeader);
  if (records.length === 0) return { ok: false, error: "No rows found. The first line should be the column names." };
  if (records.length > MAX_IMPORT_ROWS) return { ok: false, error: `That file has ${records.length.toLocaleString()} rows; the limit is ${MAX_IMPORT_ROWS.toLocaleString()} at a time. Split it and import in parts.` };
  const understood = recognizedFields(headers);
  if (!understood.includes("slug") && !(understood.includes("year") && understood.includes("number"))) {
    return { ok: false, error: "Couldn't find the columns needed to identify cards. Include card_slug, or year and card_number (the template shows the layout)." };
  }

  // 1. Parse every row.
  const parsed = records.map((rec, i) => ({ line: i + 2, res: parseRow(mapRecord(rec)) }));

  // 2. Look up the cards: by slug, and by year + card number.
  const slugs = [...new Set(parsed.flatMap((p) => (p.res.ok && p.res.row.slug ? [p.res.row.slug] : [])))];
  const bySlug = new Map<string, Cat>();
  for (let i = 0; i < slugs.length; i += 200) {
    const { data } = await supabase.from("cards").select("id, slug, name, year, card_number, catalog, sets(name)").in("slug", slugs.slice(i, i + 200));
    for (const c of (data ?? []) as unknown as Cat[]) bySlug.set(c.slug, c);
  }
  const wanted = new Map<number, Set<string>>(); // year → numbers
  for (const p of parsed) {
    if (!p.res.ok || p.res.row.slug || !p.res.row.number) continue;
    for (const y of p.res.row.years) (wanted.get(y) ?? wanted.set(y, new Set()).get(y)!).add(p.res.row.number);
  }
  const byYearNumber = new Map<string, Candidate[]>();
  for (const [year, numbers] of wanted) {
    // Card numbers are stored as written ("057", "#57"), so fetch the year and compare normalized.
    for (let from = 0; ; from += 1000) {
      const { data } = await supabase.from("cards").select("id, slug, name, year, card_number, catalog, sets(name)").eq("year", year).not("card_number", "is", null).order("id").range(from, from + 999);
      const rows = (data ?? []) as unknown as Cat[];
      for (const c of rows) {
        const n = (c.card_number ?? "").trim().replace(/^#/, "").toUpperCase().replace(/^0+(?=\d)/, "");
        if (numbers.has(n)) (byYearNumber.get(`${year}|${n}`) ?? byYearNumber.set(`${year}|${n}`, []).get(`${year}|${n}`)!).push(toCandidate(c));
      }
      if (rows.length < 1000) break;
    }
  }

  // 3. What the collector already owns, so a re-import doesn't double up.
  const owned = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("holdings").select("card_id, condition_type, grading_company, grade, cert_number").eq("user_id", user.id).order("id").range(from, from + 999);
    const rows = data ?? [];
    for (const h of rows) owned.add(dupKey(h as Parameters<typeof dupKey>[0]));
    if (rows.length < 1000) break;
  }

  // 4. Decide each row.
  const counts: Record<PreviewStatus, number> = { ready: 0, duplicate: 0, ambiguous: 0, not_found: 0, error: 0 };
  const rows: PreviewRow[] = parsed.map(({ line, res }) => {
    let out: PreviewRow;
    if (!res.ok) out = { line, status: "error", label: "", message: res.error, warnings: [] };
    else {
      const r = res.row;
      const base = { line, label: label(r), warnings: r.warnings };
      let card: { id: string; slug: string; name: string } | undefined;
      if (r.slug) {
        const c = bySlug.get(r.slug);
        if (!c) out = { ...base, status: "not_found", message: `No card with the slug "${r.slug}".` };
        else card = { id: c.id, slug: c.slug, name: c.name };
      }
      if (!r.slug) {
        const cands = r.years.flatMap((y) => byYearNumber.get(`${y}|${r.number}`) ?? []);
        const m = matchCandidates({ name: r.name, set: r.set, variant: r.variant }, cands);
        if (m.status === "matched") card = { id: m.card.id, slug: m.card.slug, name: m.card.name };
        else if (m.status === "ambiguous") out = { ...base, status: "ambiguous", message: "More than one card fits. Add the set or variant, or use the card_slug.", options: m.options.map((o) => ({ slug: o.slug, name: o.name })) };
        else out = { ...base, status: "not_found", message: "No card in the catalog matches this year, number and description." };
      }
      if (card) {
        const holding: HoldingInput = {
          card_id: card.id, condition_type: r.condition_type, grading_company: r.grading_company, grade: r.grade, cert_number: r.cert_number,
          quantity: r.quantity, purchase_price_cents: r.purchase_price_cents, acquired_at: r.acquired_at, for_trade: r.for_trade, is_public: r.is_public, notes: r.notes,
        };
        const dup = owned.has(dupKey(holding));
        out = { ...base, card, holding, status: dup ? "duplicate" : "ready", message: dup ? "You already have this exact copy, so it will be skipped." : undefined };
      }
    }
    counts[out!.status]++;
    return out!;
  });

  return { ok: true, understood, rows, counts };
}

const inputSchema = z.object({
  card_id: z.string().uuid(),
  condition_type: z.enum(["raw", "graded"]),
  grading_company: z.enum(["PSA", "BGS", "SGC"]).nullable(),
  grade: z.number().min(1).max(10).nullable(),
  cert_number: z.string().max(40).nullable(),
  quantity: z.number().int().min(1).max(999),
  purchase_price_cents: z.number().int().min(0).max(1_000_000_000).nullable(),
  acquired_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  for_trade: z.boolean(),
  is_public: z.boolean(),
  notes: z.string().max(500).nullable(),
}).refine((v) => (v.condition_type === "raw" ? v.grading_company == null && v.grade == null : v.grading_company != null && v.grade != null), { message: "Graded copies need a company and grade; raw copies can't have one." });

export type ImportResult = { ok: true; added: number; skipped: number } | { ok: false; error: string };

/** Adds the rows the collector confirmed. Re-checks every row (the browser's copy isn't trusted) and skips exact duplicates. */
export async function commitImport(items: HoldingInput[]): Promise<ImportResult> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Sign in to import a collection." };
  if (!Array.isArray(items) || items.length === 0) return { ok: false, error: "Nothing to import." };
  if (items.length > MAX_IMPORT_ROWS) return { ok: false, error: `Too many rows at once (limit ${MAX_IMPORT_ROWS.toLocaleString()}).` };

  const valid: HoldingInput[] = [];
  for (const it of items) {
    const p = inputSchema.safeParse(it);
    if (p.success) valid.push(p.data);
  }
  if (valid.length === 0) return { ok: false, error: "None of those rows were valid." };

  const owned = new Set<string>();
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("holdings").select("card_id, condition_type, grading_company, grade, cert_number").eq("user_id", user.id).order("id").range(from, from + 999);
    const rows = data ?? [];
    for (const h of rows) owned.add(dupKey(h as Parameters<typeof dupKey>[0]));
    if (rows.length < 1000) break;
  }
  const toAdd = valid.filter((h) => !owned.has(dupKey(h)));
  const skipped = items.length - toAdd.length;

  for (let i = 0; i < toAdd.length; i += 500) {
    const { error } = await supabase.from("holdings").insert(toAdd.slice(i, i + 500).map((h) => ({ ...h, user_id: user.id })));
    if (error) return { ok: false, error: `Stopped after adding ${i} of ${toAdd.length}: ${error.message}` };
  }

  revalidatePath("/collection");
  revalidatePath("/hierarchy");
  return { ok: true, added: toAdd.length, skipped };
}
