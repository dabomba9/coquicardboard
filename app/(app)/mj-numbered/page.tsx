import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAdmin } from "@/lib/admin";
import { getMyHoldings, getMyWantCardIds, getRawPrices } from "@/lib/queries";
import { getNumberedCatalog, getMyUserCards, getMyPhotos, type PhotoRow } from "@/lib/numbered";
import { ChecklistExplorer } from "@/components/checklist-explorer";
import { SECTION_SHORT_NAME, type ChecklistItem, type NumberedSection } from "@/lib/checklist-types";
import { legendArtForCatalog } from "@/lib/legends";
import { formatUsd } from "@/lib/utils";

const DESCRIPTION =
  "The serial-numbered Michael Jordan checklist: Game Action Silver /230, MJx Timepieces Bronze /230 and the Wizards Ultimate Collection /750 extras. Tick off what you own, add your own cards and photos.";

// This is the OWNER'S checklist, not a feature every account gets. The (app)
// group requires a session; isAdmin narrows that to the ADMIN_EMAILS allowlist,
// the same gate /admin/images uses. Everyone else gets notFound() — the page
// doesn't advertise that it exists. The 122 cards stay in the shared catalog
// (their /cards/<slug> pages are ordinary public card pages); it's the checklist
// surface, and the ticks/rows/photos behind it, that are private.
export const metadata: Metadata = {
  title: "MJ Numbered — Game Action Silver /230 checklist",
  description: DESCRIPTION,
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function NumberedPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdmin(user?.email)) notFound();

  const [catalog, holdings, wantIds, userCards, photos] = await Promise.all([
    getNumberedCatalog(),
    user ? getMyHoldings() : Promise.resolve([]),
    user ? getMyWantCardIds() : Promise.resolve(new Set<string>()),
    user ? getMyUserCards() : Promise.resolve([]),
    user
      ? getMyPhotos()
      : Promise.resolve({
          byCard: new Map<string, PhotoRow[]>(),
          byUserCard: new Map<string, PhotoRow[]>(),
        }),
  ]);

  const ownedIds = new Set(holdings.map((h) => h.card_id));
  const livePrices = await getRawPrices(catalog.map((c) => c.id));
  const snapshot = catalog.find((c) => c.attributes?.snapshot)?.attributes?.snapshot ?? null;

  const catalogItems: ChecklistItem[] = catalog.map((c) => {
    const a = c.attributes ?? {};
    const section = (a.section ?? "silver") as NumberedSection;
    // Silver and Timepieces read as a numbered set ("#G1", "#14"); the Wizards
    // extras are one-offs, so they keep their full name as the label.
    const label =
      section === "wizards"
        ? `${c.year}-${String((c.year ?? 0) + 1).slice(2)} Ultimate Collection #${c.card_number} /${c.print_run}`
        : `#${c.card_number}`;
    const live = livePrices.get(c.id);

    return {
      kind: "catalog",
      id: c.id,
      slug: c.slug,
      section,
      label,
      name: c.name ?? "Card",
      shortName: SECTION_SHORT_NAME[section],
      cardNumber: c.card_number,
      year: c.year,
      printRun: c.print_run,
      valueLabel: a.valueLabel ?? null,
      valueSuffix: a.valueSuffix ?? " raw",
      livePriceLabel: live != null ? formatUsd(live) : null,
      note: a.note ?? "",
      warn: a.warn ?? null,
      ebayQuery: a.ebayQuery ?? (c.name ?? ""),
      auction: !!a.auction,
      listings: a.listings ?? [],
      snapshot: a.snapshot ?? null,
      owned: ownedIds.has(c.id),
      wanted: wantIds.has(c.id),
      imageUrl: c.image_url,
      backImage: (a as { backImage?: string | null }).backImage ?? null,
      photos: (photos.byCard.get(c.id) ?? []).map((p) => ({
        id: p.id,
        url: p.public_url,
        kind: p.kind,
        caption: p.caption,
      })),
    };
  });

  const myItems: ChecklistItem[] = userCards.map((u) => ({
    kind: "user",
    id: u.id,
    slug: null,
    section: "mine",
    label: u.card_number ? `#${u.card_number}` : u.name,
    name: u.name,
    shortName: u.name,
    cardNumber: u.card_number,
    year: u.year,
    printRun: u.print_run,
    valueLabel: u.value_cents != null ? formatUsd(u.value_cents) : null,
    valueSuffix: " yours",
    livePriceLabel: null,
    note: u.note ?? "",
    warn: null,
    ebayQuery: u.ebay_query ?? u.name,
    auction: false,
    listings: [],
    snapshot: null,
    owned: u.owned,
    wanted: false,
    imageUrl: null,
    backImage: null,
    photos: (photos.byUserCard.get(u.id) ?? []).map((p) => ({
      id: p.id,
      url: p.public_url,
      kind: p.kind,
      caption: p.caption,
    })),
  }));

  const items = [...catalogItems, ...myItems];

  return (
    <div className="mx-auto max-w-6xl px-4 py-10">


      <h1 className="font-display text-lg uppercase tracking-tight">Michael Jordan numbered cards</h1>
      <p className="mt-1 text-sm text-muted">
        <span className="font-data text-base text-foreground">{catalog.length}</span> serial-numbered
        cards across three sets. Raw copies.
      </p>

      <div className="mt-5 grid gap-3 rounded-2xl border border-border/50 bg-card p-4 text-[11px] leading-relaxed text-muted sm:grid-cols-3">
        <p>
          <span className="font-sans text-[9px] uppercase tracking-wide text-muted">Silver /230 raw</span>
          <br /> $124 to $215 at auction, $150 to
          $300 at fixed price (Aug–Nov 2026). Graded PSA 9 copies sold for $300 to $500. The full
          Silver set runs roughly $4,500 to $5,500 raw.
        </p>
        <p>
          <span className="font-sans text-[9px] uppercase tracking-wide text-muted">Timepieces Bronze /230 raw</span>
          <br /> $51 to $109 at
          auction, $100 to $200 at fixed price (Nov 2026).
        </p>
        <p>
          <span className="font-sans text-[9px] uppercase tracking-wide text-muted">Before you pay</span>
          <br /> check the serial stamp (/230, not
          /2300), zoom in on the foil edges, and make offers on anything marked &ldquo;or
          offer&rdquo;. eBay is the only place with raw copies confirmed for sale — Fanatics
          Collect, Goldin, Heritage and Alt carry graded copies only.
        </p>
      </div>

      <ChecklistExplorer
        items={items}
        signedIn={!!user}
        userId={user?.id ?? null}
        snapshot={snapshot}
        placeholderArt={legendArtForCatalog("mj-numbered")}
      />
    </div>
  );
}
