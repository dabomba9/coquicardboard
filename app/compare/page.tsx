import type { Metadata } from "next";
import { TrackOnMount } from "@/components/site-signals";
import Link from "next/link";
import { CardThumb } from "@/components/card-thumb";
import { getCardBySlugCached, getCardPriceDataCached } from "@/lib/queries";
import { parseCompareParam } from "@/lib/compare";
import { ageLabel } from "@/lib/card-stats";
import { cardSearchQuery, formatCardNumber } from "@/lib/card-about";
import { ebaySearchUrl, outboundRel } from "@/lib/affiliate";
import { EbayLink } from "@/components/ebay-link";
import { legendArtForCatalog } from "@/lib/legends";
import { formatUsd } from "@/lib/utils";
import type { CardPrice, CardWithSet } from "@/lib/types";

// A picker-driven view of 2–3 specific cards: no value for search engines, so keep it
// out of the index. (Prices come from the same cached reads the card pages use.)
type Props = { searchParams: Promise<{ cards?: string | string[] }> };

// Link previews (chat, social) draw a side-by-side picture of the cards in the URL.
export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const slugs = parseCompareParam((await searchParams).cards);
  const image = slugs.length >= 2 ? `/api/og/compare?cards=${slugs.join(",")}` : null;
  return {
    title: "Compare cards",
    robots: { index: false, follow: true },
    ...(image
      ? {
          openGraph: { title: "Compare cards · Coqui Cardboard", description: "Two or three cards side by side, with prices.", images: [{ url: image, width: 1200, height: 630 }] },
          twitter: { card: "summary_large_image", images: [image] },
        }
      : {}),
  };
}

type Col = { card: CardWithSet; headline: CardPrice | null; others: CardPrice[] };

function attr(card: CardWithSet, k: string): string | null {
  const v = (card.attributes as Record<string, unknown> | null)?.[k];
  return typeof v === "string" && v ? v : null;
}

// Same player names the card page puts in its eBay search.
function playerFor(catalog: string): string {
  return /kobe|mamba/.test(catalog) ? "Kobe Bryant" : catalog === "brady-hierarchy" ? "Tom Brady" : catalog === "clemente-vault" ? "Roberto Clemente" : catalog === "killebrew-vault" ? "Harmon Killebrew" : "Michael Jordan";
}

const rows: { label: string; value: (c: Col) => string | null }[] = [
  { label: "Year", value: ({ card }) => (card.year ? String(card.year) : null) },
  { label: "Set", value: ({ card }) => card.sets?.name ?? null },
  { label: "Card #", value: ({ card }) => formatCardNumber(card.card_number) },
  { label: "Type", value: ({ card }) => attr(card, "type") ?? attr(card, "cardType") },
  { label: "Manufacturer", value: ({ card }) => card.sets?.manufacturer ?? attr(card, "manufacturer") },
  { label: "Print run", value: ({ card }) => (card.print_run ? `/${card.print_run}` : card.serial_numbered ? "Serial #'d" : null) },
];

export default async function ComparePage({ searchParams }: Props) {
  const slugs = parseCompareParam((await searchParams).cards);
  const found = await Promise.all(
    slugs.map(async (slug): Promise<Col | null> => {
      const card = await getCardBySlugCached(slug);
      if (!card) return null;
      const { prices } = await getCardPriceDataCached(card.id);
      const sorted = prices.filter((p) => p.median_cents != null).sort((a, b) => (a.grade_key === "raw" ? -1 : b.grade_key === "raw" ? 1 : 0));
      return { card, headline: sorted[0] ?? null, others: sorted.slice(1) };
    })
  );
  const cols = found.filter((c): c is Col => c !== null);

  if (cols.length < 2) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="font-display text-xl">Compare cards</h1>
        <p className="mt-3 text-sm text-muted">Pick two or three cards to see them side by side. Use the compare button on a card tile in the vault.</p>
        <Link href="/vault" className="mt-6 inline-block rounded-full bg-accent px-5 py-2 text-sm font-semibold text-black hover:brightness-110">Browse the vault</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-10">
      <Link href="/vault" className="text-xs text-muted hover:text-foreground">← Vault</Link>
      <TrackOnMount name="compare_view" />
      <h1 className="mt-2 font-display text-xl">Compare cards</h1>

      <div className="mt-6 grid auto-cols-[minmax(10.5rem,1fr)] grid-flow-col gap-4 overflow-x-auto pb-2">
        {cols.map(({ card, headline, others }) => {
          const checked = ageLabel(headline?.as_of);
          const find = ebaySearchUrl(cardSearchQuery(card.name, playerFor(card.catalog), attr(card, "ebayQuery")), `${card.slug}:compare`);
          return (
            <section key={card.id} className="min-w-0 rounded-2xl border border-border/50 bg-card p-3 sm:p-4">
              <Link href={`/cards/${card.slug}`} className="block">
                <CardThumb card={card} full placeholderArt={legendArtForCatalog(card.catalog)} />
              </Link>
              <h2 className="mt-3 text-sm font-semibold leading-snug">
                <Link href={`/cards/${card.slug}`} className="hover:text-accent">{card.name}</Link>
              </h2>

              <div className="mt-3 border-t border-border/40 pt-3">
                <div className="text-[10px] uppercase tracking-wide text-muted">Market value</div>
                {headline ? (
                  <>
                    <div className="font-num text-2xl leading-tight">{formatUsd(headline.median_cents)}</div>
                    <div className="text-[11px] text-muted">
                      {headline.grade_key}{headline.sample_size ? ` · ${headline.sample_size} sale${headline.sample_size === 1 ? "" : "s"}` : ""}
                    </div>
                    {checked && <div className={`text-[11px] ${checked.stale ? "text-amber-500" : "text-muted"}`}>Checked {checked.text}</div>}
                    {others.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px] text-muted">
                        {others.slice(0, 3).map((p) => <span key={p.grade_key}>{p.grade_key} {formatUsd(p.median_cents)}</span>)}
                      </div>
                    )}
                  </>
                ) : (
                  <div className="text-sm text-muted">No recent sales</div>
                )}
              </div>

              <dl className="mt-3 space-y-2 border-t border-border/40 pt-3 text-sm">
                {rows.map((r) => (
                  <div key={r.label}>
                    <dt className="text-[10px] uppercase tracking-wide text-muted">{r.label}</dt>
                    <dd className="font-data leading-tight">{r.value({ card, headline, others }) ?? "—"}</dd>
                  </div>
                ))}
              </dl>

              <EbayLink href={find} cardSlug={card.slug} linkKind="compare" rel={outboundRel} className="mt-4 inline-block rounded-full border border-border/60 px-3 py-1.5 text-xs font-medium hover:border-border">Find on eBay ↗</EbayLink>
            </section>
          );
        })}
      </div>
      <p className="mt-6 text-[11px] text-muted">Prices are eBay data where available · not investment advice</p>
    </div>
  );
}
