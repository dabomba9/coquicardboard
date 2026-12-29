import Link from "next/link";
import { setProgress, nextMissing, awayLabel } from "@/lib/set-progress";
import { formatCardNumber } from "@/lib/card-about";
import { formatUsd } from "@/lib/utils";
import { AddToCollectionButton } from "@/components/add-to-collection-button";

const SEGMENTS = 10;

type Card = { id: string; slug: string; name: string; card_number: string | null };

/**
 * Signed-in progress through one set: a segmented bar (same look as the XP bar), a plain-words
 * "N away" line, and the cheapest cards still missing with a one-tap add. Server-rendered from
 * the page's own data; the add button is the only client piece.
 */
export function SetProgressPanel({ cards, ownedIds, prices }: { cards: Card[]; ownedIds: string[]; prices: Record<string, number> }) {
  const owned = new Set(ownedIds);
  const p = setProgress(cards, owned);
  const next = nextMissing(cards, owned, new Map(Object.entries(prices)), 3);
  const filled = Math.floor(p.pct * SEGMENTS);
  return (
    <section className="pixel-panel mt-5 p-4" aria-label="Your progress in this set">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="font-data text-lg leading-none">
          {p.owned}<span className="text-muted">/{p.total}</span>
        </div>
        <div
          className="xp-bar min-w-[8rem] flex-1"
          role="progressbar"
          aria-label="Set completion"
          aria-valuemin={0}
          aria-valuemax={p.total}
          aria-valuenow={p.owned}
        >
          <div className="xp-bar__fill" style={{ width: `${(filled / SEGMENTS) * 100}%` }} />
        </div>
      </div>
      <p className="mt-2 text-sm">{awayLabel(p)}</p>
      {next.length > 0 && (
        <div className="mt-3">
          <h2 className="text-[11px] font-semibold uppercase tracking-wide text-muted">Next up (cheapest first)</h2>
          <ul className="mt-2 grid gap-2 sm:grid-cols-3">
            {next.map((c) => (
              <li key={c.id} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
                <Link href={`/cards/${c.slug}`} className="min-w-0 text-xs leading-tight hover:underline">
                  <span className="font-data text-muted">{formatCardNumber(c.card_number)}</span>
                  {prices[c.id] != null && <span className="ml-1.5 font-num">{formatUsd(prices[c.id])}</span>}
                  <span className="line-clamp-1 text-muted">{c.name}</span>
                </Link>
                <AddToCollectionButton cardId={c.id} label="Add" size="sm" />
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
