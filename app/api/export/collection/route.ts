import { createClient } from "@/lib/supabase/server";
import { holdingsToCsv, type ExportHolding } from "@/lib/holdings-csv";

export const dynamic = "force-dynamic";

const PAGE = 1000; // PostgREST returns at most 1,000 rows a request, so page through.

type Row = {
  condition_type: string; grading_company: string | null; grade: number | null; cert_number: string | null; quantity: number;
  purchase_price_cents: number | null; acquired_at: string | null; for_trade: boolean; is_public: boolean; notes: string | null;
  cards: { slug: string; name: string; year: number | null; card_number: string | null; catalog: string | null; sets: { name: string } | null } | null;
};

// The signed-in collector's holdings as a CSV download: one line per holding, with the card's slug so the
// file can be imported back (or into a spreadsheet) without losing which card each line is.
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Sign in to export your collection.", { status: 401, headers: { "Cache-Control": "private, no-store" } });

  const out: ExportHolding[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from("holdings")
      .select("condition_type, grading_company, grade, cert_number, quantity, purchase_price_cents, acquired_at, for_trade, is_public, notes, cards(slug, name, year, card_number, catalog, sets(name))")
      .eq("user_id", user.id)
      .order("created_at")
      .order("id")
      .range(from, from + PAGE - 1);
    if (error) return new Response("Couldn't read your collection. Try again in a moment.", { status: 500, headers: { "Cache-Control": "private, no-store" } });
    const rows = (data ?? []) as unknown as Row[];
    for (const r of rows) {
      if (!r.cards) continue;
      out.push({
        card_slug: r.cards.slug, card_name: r.cards.name, year: r.cards.year, set_name: r.cards.sets?.name ?? null,
        card_number: r.cards.card_number, catalog: r.cards.catalog, condition_type: r.condition_type, grading_company: r.grading_company,
        grade: r.grade, cert_number: r.cert_number, quantity: r.quantity, purchase_price_cents: r.purchase_price_cents,
        acquired_at: r.acquired_at, for_trade: r.for_trade, is_public: r.is_public, notes: r.notes,
      });
    }
    if (rows.length < PAGE) break;
  }

  const date = new Date().toISOString().slice(0, 10);
  return new Response(holdingsToCsv(out), {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="coqui-cardboard-collection-${date}.csv"`,
      "Cache-Control": "private, no-store",
    },
  });
}
