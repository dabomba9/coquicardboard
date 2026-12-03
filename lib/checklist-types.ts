import {
  ebaySearchUrl,
  ebaySoldUrl,
  ebayAuctionUrl,
  ebayBinUrl,
} from "@/lib/affiliate";

// Pure types + display metadata for the MJ numbered checklist. No "server-only"
// here on purpose: both the server page (lib/numbered.ts) and the client
// explorer import from this module.

export const NUMBERED_CATALOG = "mj-numbered";

/** Bucket holding owner-uploaded card photos (migration 0009). */
export const USER_IMAGE_BUCKET = "user-images";

/**
 * Return shape of the checklist Server Actions. It lives here rather than in
 * lib/actions/checklist.ts because a "use server" module may only export async
 * functions — exporting a type or a const from one fails the build.
 */
export type ChecklistState = { error?: string; ok?: boolean; note?: string } | null;

export type NumberedSection = "silver" | "timepieces" | "wizards";

/** A snapshot of one eBay listing as it stood on the dataset's snapshot date. */
export type ChecklistListing = { text: string; url: string; auction?: boolean };

export type NumberedAttrs = {
  numbered_key?: string;
  section?: NumberedSection;
  brand?: string;
  manufacturer?: string;
  printRun?: number;
  valueLabel?: string | null;
  valueSuffix?: string;
  note?: string;
  warn?: string | null;
  ebayQuery?: string;
  auction?: boolean;
  listings?: ChecklistListing[];
  snapshot?: string;
};

export type ChecklistPhoto = {
  id: string;
  url: string;
  kind: string;
  caption: string | null;
};

/** One row of the checklist — either a seeded catalog card or the owner's own. */
export type ChecklistItem = {
  kind: "catalog" | "user";
  /** cards.id for a catalog row, user_cards.id for an owner row. */
  id: string;
  /** Catalog rows link to their card page. */
  slug: string | null;
  section: NumberedSection | "mine";
  /** Short display label: "#G1", "#14", or the full name for extras/own rows. */
  label: string;
  name: string;
  /** Short set name for the thumb tile — the full `name` is far too long there. */
  shortName: string;
  cardNumber: string | null;
  year: number | null;
  printRun: number | null;
  /** The artifact's own string, e.g. "$84 to $382". Null when it had no figure. */
  valueLabel: string | null;
  valueSuffix: string;
  /** Live price from card_prices when the eBay pipeline has one. */
  livePriceLabel: string | null;
  note: string;
  warn: string | null;
  ebayQuery: string;
  auction: boolean;
  listings: ChecklistListing[];
  snapshot: string | null;
  owned: boolean;
  wanted: boolean;
  imageUrl: string | null;
  /** TCDB back scan, when the catalog has one (attributes.backImage). */
  backImage: string | null;
  photos: ChecklistPhoto[];
};

export type ChecklistFilter = "all" | "need" | "owned" | "listed" | "auction" | "photos";

export const CHECKLIST_FILTERS: { key: ChecklistFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "need", label: "Still need" },
  { key: "owned", label: "Owned" },
  { key: "listed", label: "Listed then" },
  { key: "auction", label: "Auctions" },
  { key: "photos", label: "With photos" },
];

/** Section headings, in display order. `total` drives the per-set progress count. */
export const NUMBERED_SECTIONS: {
  key: NumberedSection | "mine";
  title: string;
  blurb: string;
  total: number | null;
}[] = [
  {
    key: "silver",
    title: "Game Action Silver /230",
    blurb: "1998-99 Upper Deck MJ Living Legend, #G1 to #G30.",
    total: 30,
  },
  {
    key: "wizards",
    title: "Wizards extras",
    blurb: "Upper Deck Ultimate Collection, numbered to 750. Not part of the Silver count.",
    total: null,
  },
  {
    key: "timepieces",
    title: "MJx Timepieces Bronze /230",
    blurb:
      "1998 Upper Deck MJx, die-cut, numbered to 230. The set is cards #1 to #45 and #66 to #110. The Red version is /2300 and the Gold is /23, so check the stamp.",
    total: 90,
  },
  {
    key: "mine",
    title: "Cards you added",
    blurb: "Your own rows. Only you can see these.",
    total: null,
  },
];

/** Short set name per section, for the thumb tile. */
export const SECTION_SHORT_NAME: Record<NumberedSection, string> = {
  silver: "Game Action Silver",
  timepieces: "Timepieces Bronze",
  wizards: "Ultimate Collection",
};

/**
 * eBay search URLs for a card — always built fresh, never from the snapshot.
 * Routed through lib/affiliate so EPN tracking applies wherever it's configured.
 * `customId` (the card slug) flows through to EPN reporting.
 */
export function ebayLinks(query: string, customId?: string): { label: string; url: string }[] {
  return [
    { label: "All live", url: ebaySearchUrl(query, customId) },
    { label: "Auctions", url: ebayAuctionUrl(query, customId) },
    { label: "Buy It Now", url: ebayBinUrl(query, customId) },
    { label: "Sold prices", url: ebaySoldUrl(query, customId) },
  ];
}
