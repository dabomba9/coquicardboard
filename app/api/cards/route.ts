import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isEmptySearch, parseSearch, type ParsedSearch } from "@/lib/card-search";

// Card search for the ⌘K command palette. With `?q=`, does a server-side name
// search across BOTH catalogs (hierarchy + vault), capped at 30 — so all 12.5k
// cards are searchable without shipping them to the client. No query → a small
// default list of hierarchy grails.
// The query is split into words (see parseSearch): every word must appear in the name, a
// 4-digit year matches the year column or the name, and "rookie"/"insert"/"parallel" match
// the card's flag or the word in its name. parseSearch strips `%`, `_` and filter syntax, so
// the input is always treated literally.

// Adds the parsed search's conditions to a cards query. Each call is ANDed with the others.
// The builder's generic types nest too deeply to name here, so it is typed loosely on purpose.
type Filterable = { ilike(c: string, p: string): Filterable; or(f: string): Filterable };
function applySearch<T>(query: T, p: ParsedSearch): T {
  let out = query as unknown as Filterable;
  for (const t of p.terms) out = out.ilike("name", `%${t}%`);
  if (p.year !== null) out = out.or(`year.eq.${p.year},name.ilike.%${p.year}%`);
  if (p.rookie) out = out.or("is_rookie.eq.true,name.ilike.%rookie%");
  if (p.insert) out = out.or("is_insert.eq.true,name.ilike.%insert%");
  if (p.parallel) out = out.or("is_parallel.eq.true,name.ilike.%parallel%");
  return out as unknown as T;
}

export async function GET(request: NextRequest) {
  const parsed = parseSearch(request.nextUrl.searchParams.get("q") ?? "");
  const q = isEmptySearch(parsed) ? "" : "x";
  const supabase = await createClient();

  const cols = "name, slug, tier_id, catalog, year, sets(name)";
  type Row = { name: string; slug: string; tier_id: number | null; catalog: string; year: number | null; sets: { name: string }[] | { name: string } | null };

  let data: Row[] | null = null;
  let error: unknown = null;
  if (q) {
    // Search BOTH catalogs and merge so vault matches always surface (hierarchy
    // rows are physically first, so a single capped scan would hide the vault).
    const [hier, vault] = await Promise.all([
      applySearch(supabase.from("cards").select(cols).in("catalog", ["mj-hierarchy", "kobe-hierarchy", "mamba-hierarchy", "brady-hierarchy"]), parsed).order("name").limit(10),
      applySearch(supabase.from("cards").select(cols).in("catalog", ["mj-vault", "kobe-vault", "clemente-vault", "killebrew-vault"]), parsed).order("name").limit(20),
    ]);
    error = hier.error || vault.error;
    data = [...((hier.data as Row[]) ?? []), ...((vault.data as Row[]) ?? [])];
  } else {
    const res = await supabase.from("cards").select(cols).eq("catalog", "mj-hierarchy").order("tier_id").order("rarity_rank").limit(12);
    data = res.data as Row[];
    error = res.error;
  }
  if (error) return NextResponse.json({ cards: [] }, { status: 200 });

  const setName = (s: Row["sets"]) => (Array.isArray(s) ? s[0]?.name : s?.name) ?? null;
  const cards = ((data as Row[]) ?? []).map((c) => ({
    name: c.name,
    slug: c.slug,
    tier_id: c.tier_id,
    catalog: c.catalog,
    year: c.year,
    set: setName(c.sets),
  }));
  return NextResponse.json({ cards }, { headers: { "Cache-Control": q ? "no-store" : "public, max-age=300" } });
}
