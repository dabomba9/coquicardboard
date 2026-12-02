/**
 * Builds data/mj-numbered.json — the MJ numbered-card checklist dataset.
 *
 *   npx tsx admin/build-numbered-dataset.ts
 *
 * Card NAMES follow TCDB, taken from the Jordan Vault (catalog='mj-vault'),
 * which already carries all 122 of these cards. Verified uniform across every
 * one of them, so they're written here as patterns rather than a lookup table.
 * Everything else (values, notes, listings) comes from the "MJ Game Action
 * Silver /230 raw checklist" artifact, read on 29 Nov 2026. Three sections, 122 cards:
 *   - Game Action Silver /230      30 cards (#G1..#G30)
 *   - MJx Timepieces Bronze /230   90 cards (#1..#45, #66..#110)
 *   - Wizards extras /750           2 cards (Ultimate Collection #67, #60)
 *
 * The Timepieces rows are generated from lookup maps (same as the artifact did),
 * so this script exists rather than a hand-written JSON blob: re-running it is
 * how the dataset gets corrected.
 *
 * Values: `valueLabel` is the artifact's string verbatim ("$84 to $382"). The
 * numeric `valueCents` is the LOW end of a range — conservative, never
 * overstates a portfolio — and is only a fallback: a real card_prices row from
 * `npm run prices:ebay` supersedes it everywhere in the app.
 *
 * `listings` is a dated snapshot of live eBay listings (29 Nov 2026). They go
 * stale; the UI labels them with the snapshot date and always builds its own
 * live eBay search links from `ebayQuery`.
 */
import { writeFileSync } from "node:fs";
import { join } from "node:path";

const SNAPSHOT = "2026-11-29";
const E = "https://www.ebay.com/itm/";

export type Listing = { text: string; url: string; auction?: boolean };
export type NumberedCard = {
  key: string;                  // stable id within the dataset: G1, T14, U67
  section: "silver" | "timepieces" | "wizards";
  name: string;
  cardNumber: string;
  year: number;
  manufacturer: string;
  brand: string;
  printRun: number;
  valueLabel: string | null;    // artifact's string, verbatim
  valueSuffix: string;          // " raw" | " old guide"
  valueCents: number | null;    // low end of valueLabel, or null
  note: string;
  warn: string | null;
  ebayQuery: string;
  auction: boolean;
  listings: Listing[];
};

/** Low end of "$84 to $382" / "$61" -> cents. Null when there's no figure. */
function lowCents(label: string | null): number | null {
  if (!label) return null;
  const m = label.match(/\$([\d,]+(?:\.\d+)?)/);
  if (!m) return null;
  return Math.round(parseFloat(m[1].replace(/,/g, "")) * 100);
}

// ---------------------------------------------------------------------------
// Game Action Silver /230 — 1998-99 Upper Deck MJ Living Legend, #G1..#G30
// ---------------------------------------------------------------------------
type SilverSeed = {
  n: number; val: string | null; note: string; warn?: string;
  auction?: boolean; listings?: Listing[];
};

const SILVER: SilverSeed[] = [
  { n: 1, val: "$61", note: "Last sale found was Aug 2025. The market is higher now" },
  { n: 2, val: "$72", note: "Older sales of $72 to $110. The market is higher now" },
  { n: 3, val: "$53 to $105", note: "Two raw auctions live. Graded copies sold for $330 (PSA 8) and $500 (PSA 9)", auction: true,
    listings: [
      { text: "Auction: $104.50, 9 bids, ends around midnight 29 Nov. Delivery $15.74", url: E + "377648835193", auction: true },
      { text: "Auction: $53, 5 bids, ends about 6 Dec. Delivery $13.70", url: E + "377660420306", auction: true },
      { text: "PSA 7, $299.99 or offer", url: E + "327383239896" },
    ] },
  { n: 4, val: null, note: "No recent raw sale found" },
  { n: 5, val: null, note: "No recent raw sale found" },
  { n: 6, val: null, note: "Only graded copies listed",
    listings: [{ text: "PSA 8, $799 or offer", url: E + "800900664684" }] },
  { n: 7, val: "$200", note: "A raw copy sold for $199.95 on 13 Oct 2026, so $380 is too high",
    listings: [
      { text: "Raw, $379.99 Buy It Now. Delivery $36.34", url: E + "800815230650" },
      { text: "BGS 9, serial 156/230, $400 + $3 delivery", url: E + "137737323085" },
    ] },
  { n: 8, val: null, note: "No recent raw sale found" },
  { n: 9, val: "$89", note: "Last sale found was Feb 2025. The market is higher now" },
  { n: 10, val: "$80", note: "Last raw sale $80, Jan 2026" },
  { n: 11, val: "$90", note: "Last sale found was Jun 2025. This seller has taken offers about 25% under asking",
    listings: [{ text: "Raw, $199.95 or offer, serial 157/230. Delivery $24.52", url: E + "800967625287" }] },
  { n: 12, val: null, note: "No raw copy listed. A PSA 6 sold for $232 in Sep 2026" },
  { n: 13, val: null, note: "No recent raw sale found" },
  { n: 14, val: null, note: "No recent raw sale found", auction: true,
    listings: [
      { text: "Auction, PSA graded, serial 99/230: $13.50, 9 bids, ends tonight 29 Nov. Ships from Thailand, delivery $12.99", url: E + "366830666451", auction: true },
      { text: "Raw, seller's own grade 8.5, $349.99 Buy It Now", url: E + "198442022928" },
    ] },
  { n: 15, val: "$84 to $382", note: "A near-mint raw copy sold for $382 on 28 Oct 2026. A PSA 7 sold for $300" },
  { n: 16, val: "$145 to $190", note: "A chipped raw copy listed at $189.95 sold on 23 Oct 2026 by accepted offer" },
  { n: 17, val: "$195", note: "A raw copy listed at $195 or offer sold on 23 Sep 2026", auction: true,
    listings: [{ text: "Auction: raw, serial 187/230, $45, 4 bids, ends about 4 Dec. Fulfilled by COMC, delivery $18.37", url: E + "336915242974", auction: true }] },
  { n: 18, val: null, note: "No recent raw sale found" },
  { n: 19, val: "$114", note: "Last raw sale found was Aug 2025",
    listings: [{ text: "PSA 9, $799 or offer", url: E + "227056046354" }] },
  { n: 20, val: null, note: "No raw sale found",
    listings: [{ text: "PSA graded, serial 134/230, $450 or offer", url: E + "900075965562" }] },
  { n: 21, val: null, note: "No recent raw sale found" },
  { n: 22, val: "$125 to $169", note: "Raw copies sold at auction for $124.50 and $169.16 in Oct 2026", warn: "Check photos",
    listings: [{ text: "Raw, $224.95 or offer. Listing details say G11, so confirm the card number. Delivery $25.51", url: E + "800894648654" }] },
  { n: 23, val: "$150", note: "A raw copy sold for $149.99 on 25 Oct 2026",
    listings: [{ text: "PSA 7, $600 or offer", url: E + "237199779843" }] },
  { n: 24, val: "$84 to $98", note: "Raw sales from 2025. A PSA 9 sold for $300 on 19 Nov 2026" },
  { n: 25, val: null, note: "No raw sale found. A PSA 9 sold for $194, Dec 2025" },
  { n: 26, val: "$200", note: "A raw copy sold for $199.95 on 13 Oct 2026, so $380 is too high",
    listings: [{ text: "Raw, $379.99 Buy It Now. Delivery $36.34", url: E + "800815716423" }] },
  { n: 27, val: "$121", note: "Older guide value. A graded BCCG 10 sold for $120, Dec 2025",
    listings: [
      { text: "Raw, $300 or offer, Excellent. Delivery $29.45", url: E + "128166513529" },
      { text: "Raw, $299.99 or offer, NM or better, no returns. Delivery $28.97", url: E + "800783746146" },
    ] },
  { n: 28, val: "$200", note: "A raw copy listed at $199.98 or offer sold on 14 Oct 2026" },
  { n: 29, val: null, note: "No recent raw sale found", warn: "Check photos",
    listings: [{ text: "Raw, $199.99 Buy It Now. Details say print run 2300, so confirm the /230 stamp. Delivery $29.53", url: E + "237111012009" }] },
  { n: 30, val: null, note: "No raw sale found. A PSA 9 sold for $350 on 14 Oct 2026" },
];

const silverCards: NumberedCard[] = SILVER.map((c) => ({
  key: `G${c.n}`,
  section: "silver",
  // TCDB: "1998 Upper Deck Michael Jordan Living Legend - Game Action Silver #G1 Michael Jordan"
  name: `1998 Upper Deck Michael Jordan Living Legend - Game Action Silver #G${c.n} Michael Jordan`,
  cardNumber: `G${c.n}`,
  year: 1998,
  manufacturer: "Upper Deck",
  brand: "Upper Deck MJ Living Legend Game Action Silver",
  printRun: 230,
  valueLabel: c.val,
  valueSuffix: " raw",
  valueCents: lowCents(c.val),
  note: c.note,
  warn: c.warn ?? null,
  ebayQuery: `1998 upper deck game action jordan G${c.n} 230`,
  auction: !!c.auction,
  listings: c.listings ?? [],
}));

// ---------------------------------------------------------------------------
// MJx Timepieces Bronze /230 — 1998 Upper Deck MJx, #1..#45 and #66..#110
// ---------------------------------------------------------------------------
const TP_PRICE: Record<number, number> = {
  1: 30, 2: 154, 3: 37, 4: 60, 5: 57, 6: 31, 7: 47, 8: 35, 9: 45, 10: 38, 11: 38, 12: 45, 13: 35,
  14: 40, 15: 24, 16: 75, 17: 17, 19: 29, 24: 99, 25: 44, 26: 72, 27: 48, 31: 64, 32: 39, 67: 38,
  94: 51, 98: 33, 102: 15, 103: 27, 108: 40,
};

const TP_NOTE: Record<number, string> = {
  3: "A raw copy sold for $180 on 13 Nov 2026",
  27: "A raw copy, serial 7/230, sold for $150 on 27 Nov 2026",
  42: "A raw copy sold at auction for $72.75 on 10 Nov 2026",
  87: "The $114.99 copy is the cheapest raw Timepieces Bronze listed right now",
  101: "A raw copy sold for $199 on 15 Nov 2026",
  108: "A raw copy sold for $100 on 28 Nov 2026",
};

const TP_LIST: Record<number, Listing[]> = {
  1: [{ text: "Raw, $199.85. Delivery $29.38", url: E + "198702488325" }],
  14: [{ text: "Raw, serial 140/230, $249.99. Title suggests #14, so confirm from photos", url: E + "820100837752" }],
  18: [{ text: "Raw, serial 38/230, $203.55, fulfilled by COMC", url: E + "257829667415" }],
  19: [{ text: "Raw, $384.99 with free delivery", url: E + "206706972089" }],
  21: [{ text: "Raw, serial 003/230, $190 or offer", url: E + "940041457541" }],
  24: [{ text: "Raw, $200 or offer", url: E + "257765023327" }],
  32: [{ text: "Raw, serial 228/230, $249.99. Title suggests #32, so confirm from photos", url: E + "820100837759" }],
  36: [{ text: "Raw, serial 182/230, $180 or offer", url: E + "940041452316" }],
  38: [{ text: "Auction, PSA 8, serial 070/230: starts at $399.99, no bids, about 5 days left", url: E + "327481162486", auction: true }],
  68: [{ text: "Raw, serial 108/230, $249.99. Title suggests #68, so confirm from photos", url: E + "820100837753" }],
  69: [
    { text: "Raw, $229.99. Delivery $22.41", url: E + "157882200230" },
    { text: "Raw, serial 90/230, $300 or offer", url: E + "306910737358" },
  ],
  71: [{ text: "Raw, serial 078/230, $206.95 or offer", url: E + "389966482275" }],
  73: [{ text: "Raw, serial 106/230, $190 or offer", url: E + "940041471922" }],
  74: [{ text: "Raw, $450 or offer", url: E + "358541894611" }],
  76: [{ text: "Raw, serial 093/230, $180 or offer", url: E + "940041426830" }],
  79: [{ text: "Raw, $610 or offer", url: E + "358541937203" }],
  87: [
    { text: "Raw, $114.99 or offer. Delivery $22.01", url: E + "860116937210" },
    { text: "Raw, serial 230/230 (the last copy), $230 or offer", url: E + "188724023644" },
  ],
  88: [{ text: "Raw, serial 105/230, $180 or offer. Title suggests #88, so confirm from photos", url: E + "940041448657" }],
  92: [{ text: "Raw, serial 8/230, $228.35, fulfilled by COMC", url: E + "336888469360" }],
  97: [{ text: "Raw, $249.99. Delivery $23.21", url: E + "157882200234" }],
  99: [{ text: "Raw, $450 or offer", url: E + "377557225255" }],
  101: [{ text: "Raw, $195 or offer. Delivery $29.03", url: E + "158206975690" }],
  109: [{ text: "Raw, $249.99. Delivery $23.21", url: E + "157882200245" }],
  110: [
    { text: "Raw, serial 131/230, $180 or offer", url: E + "940041449660" },
    { text: "Auction, PSA 9: starts at $395, no bids, about 4 days left", url: E + "366841109297", auction: true },
  ],
};

const timepiecesCards: NumberedCard[] = [];
for (let i = 1; i <= 110; i++) {
  if (i > 45 && i < 66) continue; // the set skips #46..#65
  const price = TP_PRICE[i];
  const listings = TP_LIST[i] ?? [];
  timepiecesCards.push({
    key: `T${i}`,
    section: "timepieces",
    // TCDB: "1998 Upper Deck MJx - Timepieces Bronze #1 Michael Jordan"
    name: `1998 Upper Deck MJx - Timepieces Bronze #${i} Michael Jordan`,
    cardNumber: String(i),
    year: 1998,
    manufacturer: "Upper Deck",
    brand: "Upper Deck MJx Timepieces Bronze",
    printRun: 230,
    valueLabel: price ? `$${price}` : null,
    valueSuffix: " old guide",
    valueCents: price ? price * 100 : null,
    note: TP_NOTE[i] ?? (price
      ? "Guide value is out of date. Raw copies now sell for $51 to $200"
      : "No price for this number. Raw copies sell for $51 to $200"),
    warn: null,
    ebayQuery: `1998 upper deck mjx timepieces bronze jordan ${i} 230`,
    auction: listings.some((l) => l.auction),
    listings,
  });
}

// ---------------------------------------------------------------------------
// Wizards extras — Upper Deck Ultimate Collection /750. Not part of the /230 sets.
// ---------------------------------------------------------------------------
const wizardsCards: NumberedCard[] = [
  {
    key: "U67",
    section: "wizards",
    name: "2002-03 Upper Deck Ultimate Collection #67 Michael Jordan",
    cardNumber: "67",
    year: 2002,
    manufacturer: "Upper Deck",
    brand: "Upper Deck Ultimate Collection",
    printRun: 750,
    valueLabel: "$83 to $100",
    valueSuffix: " raw",
    valueCents: lowCents("$83 to $100"),
    note: "His final season. Raw sales in early 2026 were $83 to $100. The $100 copy seen earlier is no longer listed",
    warn: null,
    ebayQuery: "2002-03 upper deck ultimate collection michael jordan 67 750",
    auction: true,
    listings: [
      { text: "Raw, serial 553/750, $599.99 + $48.57 delivery. Far above recent sales", url: E + "254576057947" },
      { text: "BGS 8.5, $332.17", url: E + "137367805546" },
      { text: "Auction, PSA 9: starts at $969.99, no bids, about 2 days left", url: E + "940112003982", auction: true },
    ],
  },
  {
    key: "U60",
    section: "wizards",
    name: "2001-02 Upper Deck Ultimate Collection #60 Michael Jordan",
    cardNumber: "60",
    year: 2001,
    manufacturer: "Upper Deck",
    brand: "Upper Deck Ultimate Collection",
    printRun: 750,
    valueLabel: "$70 to $178",
    valueSuffix: " raw",
    valueCents: lowCents("$70 to $178"),
    note: "One of his first Wizards cards. Raw sales: $178 (Mar 2026), $70 (Oct 2025), $100 (Dec 2024). The $215 copy seen earlier is no longer listed",
    warn: null,
    ebayQuery: "2001-02 upper deck ultimate collection michael jordan 60 750",
    auction: true,
    listings: [
      { text: "Auction, raw: starts at $354.99 or offer, no bids, about 5 days left. Far above recent sales", url: E + "940120410143", auction: true },
    ],
  },
];

const all: NumberedCard[] = [...silverCards, ...wizardsCards, ...timepiecesCards];

const out = { snapshot: SNAPSHOT, count: all.length, cards: all };
const path = join(process.cwd(), "data/mj-numbered.json");
writeFileSync(path, JSON.stringify(out, null, 2) + "\n");

const bySection = all.reduce<Record<string, number>>((a, c) => {
  a[c.section] = (a[c.section] ?? 0) + 1;
  return a;
}, {});
console.log(`Wrote ${all.length} cards to data/mj-numbered.json`);
console.log(
  `  silver ${bySection.silver} · timepieces ${bySection.timepieces} · wizards ${bySection.wizards}`
);
console.log(`  with a value: ${all.filter((c) => c.valueCents != null).length}`);
console.log(`  with listings: ${all.filter((c) => c.listings.length > 0).length}`);
