// The Brady Hierarchy — a curated, career-spanning ranking of Tom Brady's most
// significant cards into 4 tiers, built the way the Mamba and Jordan hierarchies are.
// There is no published Brady hierarchy, so this is our own curation.
//
// Rules: no autographs (so no Playoff Contenders Rookie Ticket), no one-of-ones (so no
// 2005 Finest Superfractor), no memorabilia-autograph cards. Serial-numbered cards of any
// run above 1 are in. Tiers follow what top-grade copies sell for (Card Ladder PSA 10 last
// sold, checked 29 Dec 2026): Tier 1 about $25K and up, Tier 2 about $5K–$25K, Tier 3 about
// $1K–$5K, Tier 4 below that. Brady's market is smaller than Kobe's, so the cut-offs are
// lower than the Mamba Hierarchy's.
//
// Card choices come from Card Ladder (priced) plus published expert lists: SI's essential
// non-rookie guide and top non-rookie sales, the CGC Brady guide, FanSided, and Ludex's
// most-graded list. Rows flagged `e` have no checked sale; they sit where print run and the
// expert lists place them. Card numbers were cross-checked against at least two sources
// each (29 Dec 2026); the notes beside a row mention any caveat.
//
// Tiers + assignments are a judgment call and easy to adjust.
//
// SLUGS are name-based ("brady-…"). Do not rename a row once it has holdings or images.
import type { SeedCard } from "./catalog";

export type BradyTier = { id: number; name: string; slug: string; rank: number; description: string };

export const BRADY_TIERS: BradyTier[] = [
  { id: 1, name: "The GOAT", slug: "the-goat", rank: 1,
    description: "The grails — Brady's most coveted cards. Top-grade sales of about $25K and up." },
  { id: 2, name: "Seven Rings", slug: "seven-rings", rank: 2,
    description: "Elite chase cards — premium rookie parallels and key inserts that sell for about $5K–$25K." },
  { id: 3, name: "Patriot Way", slug: "patriot-way", rank: 3,
    description: "Collector favorites — the better rookie-year cards and inserts, about $1K–$5K." },
  { id: 4, name: "Sixth Round", slug: "sixth-round", rank: 4,
    description: "The foundation — attainable but essential Brady cards, from the 199th pick to Tampa Bay." },
];

const MFR: Record<string, string> = {
  "Bowman": "Topps", "Bowman Chrome": "Topps", "Topps": "Topps", "Topps Chrome": "Topps",
  "Finest": "Topps", "Topps Pristine": "Topps", 
  "Prizm": "Panini", "Donruss": "Panini", "Donruss Optic": "Panini", "Select": "Panini",
  "Mosaic": "Panini", "Absolute": "Panini", "Phoenix": "Panini", "Panini": "Panini",
  "Upper Deck": "Upper Deck", "SPx": "Upper Deck", "SP Authentic": "Upper Deck",
  "Upper Deck Black Diamond": "Upper Deck", "Upper Deck Gold Reserve": "Upper Deck",
  "Upper Deck Pros & Prospects": "Upper Deck", "Upper Deck Victory": "Upper Deck",
  "Upper Deck Graded": "Upper Deck", "Upper Deck Ultimate Collection": "Upper Deck",
  "Ultra": "Fleer", "E-X": "Fleer", "Fleer Tradition": "Fleer", "Fleer Metal": "Fleer", "Fleer Showcase": "Fleer",
  "Pacific": "Pacific", "Pacific Paramount": "Pacific", "Pacific Aurora": "Pacific", "Pacific Crown Royale": "Pacific",
  "SkyBox Impact": "SkyBox", "SkyBox Dominion": "SkyBox",
  "Leaf Limited": "Leaf", "Quantum Leaf": "Leaf", "Press Pass": "Press Pass", "Score": "Score",
};

// [tier, year, brand, variant, number, flags, serial, who]
//   flags: r rookie · i insert · p parallel · e estimated tier (no checked sale)
type Row = [number, number, string, string, string | undefined, string, number | undefined, string | undefined];
const R = (tier: number, year: number, brand: string, variant: string, num?: string, flags = "", serial?: number, who?: string): Row =>
  [tier, year, brand, variant, num, flags, serial, who];

const CARDS: Row[] = [
  // ───────────────────────── Tier 1 — The GOAT ─────────────────────────
  R(1, 2000, "Bowman Chrome", "Refractor", "236", "rp"),
  R(1, 2021, "Absolute", "Kaboom! Gold", "K24", "ip", 10), // Patriots card
  R(1, 2000, "SPx", "Spectrum", "130", "rp", 25),
  R(1, 2002, "Finest", "XFractor", "50", "p", 20),
  R(1, 2021, "Absolute", "Kaboom! Gold", "K19", "ip", 10), // Buccaneers card
  R(1, 2002, "Topps Chrome", "Ring of Honor Refractor", "TB36", "ip", 100),
  R(1, 2000, "SP Authentic", "", "118", "r", 1250),
  R(1, 2000, "Upper Deck", "Star Rookie Exclusives Silver", "254", "rp", 100),
  R(1, 2000, "Ultra", "Platinum Medallion", "234P", "rp", 25),
  R(1, 2019, "Absolute", "Kaboom!", "K-TB", "i"),
  R(1, 2000, "E-X", "", "122", "r", 1500),
  R(1, 2018, "Panini", "Kaboom!", "TB", "i"),
  R(1, 2003, "Finest", "Gold Refractor", "35", "p", 50),
  R(1, 2000, "Leaf Limited", "", "378", "r", 350),
  R(1, 2000, "Upper Deck Black Diamond", "Gold", "126", "rp", 500),
  R(1, 2002, "Topps Chrome", "Black Refractor", "100", "p", 599),

  // ───────────────────────── Tier 2 — Seven Rings ─────────────────────────
  R(2, 2000, "SPx", "", "130", "r", 1350),
  R(2, 2003, "Topps Pristine", "Gold Refractor", "26", "p", 150),
  R(2, 2000, "Upper Deck Gold Reserve", "", "215", "r", 2500),
  R(2, 2003, "Finest", "Gold XFractor", "35", "p", 175),
  R(2, 2020, "Absolute", "Kaboom!", "K-TB", "i"),
  R(2, 2021, "Donruss", "Downtown Gold", "DT-23", "ip", 10),
  R(2, 2017, "Prizm", "Gold", "33", "p", 10),
  R(2, 2020, "Donruss Optic", "Downtown", "DT22", "i"),
  R(2, 2000, "Bowman Chrome", "", "236", "r"),
  R(2, 2000, "Pacific Crown Royale", "Premiere Date", "110", "rp", 145),
  // Topps cites a $16.2K PSA 10 (Oct 2025); one source files the /25 under 2006, so the year is worth a recheck.
  R(2, 2005, "Finest", "Black XFractor", "105", "p", 25),
  R(2, 2018, "Donruss Optic", "Downtown", "DT1", "i"),
  R(2, 2011, "Topps Chrome", "Crystal Atomic Refractor", "20", "pe", 139), // /139 inferred from other players in the set
  R(2, 2000, "Bowman", "", "236", "r"),
  R(2, 2000, "Fleer Showcase", "", "136", "r", 2000),
  // Game-used jersey patch, not an autograph. PSA 9 sold $9.3K (Jun 2025), PSA 8 $16.2K (Apr 2022).
  R(2, 2004, "Upper Deck Ultimate Collection", "Super Patch", "USP-TB", "i", 15),
  R(2, 2002, "Topps Pristine", "Gold Refractor", "15", "p", 79),
  R(2, 2002, "Finest", "Refractor", "50", "p", 250),
  R(2, 2000, "Upper Deck", "Star Rookie", "254", "r"),
  R(2, 2021, "Donruss", "Downtown", "DT-23", "i"),
  R(2, 2000, "Upper Deck Black Diamond", "", "126", "r"),
  R(2, 2000, "Ultra", "Gold Medallion", "234G", "rp"),
  R(2, 2000, "Upper Deck Pros & Prospects", "", "124", "r", 1000),
  R(2, 2020, "Prizm", "Stained Glass", "6", "i"),

  // ───────────────────────── Tier 3 — Patriot Way ─────────────────────────
  R(3, 2018, "Prizm", "Silver", "69", "p"),
  R(3, 2020, "Donruss", "Night Moves", "NMTB", "i"),
  R(3, 2000, "Ultra", "", "234", "r"),
  R(3, 2000, "Pacific Crown Royale", "", "110", "r"),
  R(3, 2002, "Topps Chrome", "", "100"),
  R(3, 2003, "Topps Chrome", "Gold XFractor", "124", "p", 101),
  R(3, 2000, "SkyBox Impact", "", "27", "r"),
  R(3, 2000, "Pacific", "", "403", "r"),
  R(3, 2000, "Pacific Paramount", "", "138", "r"),
  R(3, 2000, "SkyBox Dominion", "Extra", "234", "rp", undefined, "Tom Brady & Giovanni Carmazzi"),
  R(3, 2020, "Donruss", "", "230"),
  R(3, 2002, "Topps", "", "248"),
  R(3, 2020, "Mosaic", "Stained Glass", "2", "i"),
  R(3, 2000, "Fleer Tradition", "", "352", "r", undefined, "Tom Brady & Dave Stachelski"),
  R(3, 2020, "Donruss Optic", "Downtown", "DT-4", "i"),
  R(3, 2000, "Fleer Metal", "", "267", "r"),
  R(3, 2003, "Ultra", "Gold Medallion", "114", "p"),
  R(3, 2000, "Pacific Aurora", "", "84", "r"),
  R(3, 2002, "SPx", "", "6", "e"),
  R(3, 2000, "Upper Deck Victory", "", "326", "re"),
  R(3, 2000, "Press Pass", "", "37", "re"),
  R(3, 2000, "Quantum Leaf", "", "343", "re"),

  // ───────────────────────── Tier 4 — Sixth Round ─────────────────────────
  R(4, 2002, "Topps Chrome", "Ring of Honor", "TB36", "i"),
  R(4, 2019, "Prizm", "Silver", "18", "p"),
  R(4, 2017, "Prizm", "Silver", "33", "p"),
  R(4, 2020, "Prizm", "Silver", "255", "p"),
  R(4, 2016, "Donruss Optic", "Holo", "62", "p"),
  R(4, 2002, "Finest", "", "50"),
  R(4, 2014, "Topps Chrome", "Refractor (Blue Jersey)", "62", "p"),
  R(4, 2014, "Topps Chrome", "XFractor (Blue Jersey)", "62", "p"),
  R(4, 2000, "SkyBox Dominion", "", "234", "r", undefined, "Tom Brady & Giovanni Carmazzi"),
  R(4, 2018, "Prizm", "", "69"),
  R(4, 2017, "Prizm", "", "33"),
  R(4, 2014, "Topps Chrome", "(Blue Jersey)", "62"),
  R(4, 2019, "Prizm", "", "18"),
  R(4, 2020, "Prizm", "", "255"),
  R(4, 2000, "Score", "", "316", "re"),
  R(4, 2000, "Pacific Crown Royale", "Rookie Royalty", "2", "ri"),
  R(4, 2000, "Upper Deck Graded", "", "104", "re"),
  R(4, 2002, "SP Authentic", "", "1", "e"),
  R(4, 2002, "Bowman Chrome", "", "99", "e"),
  R(4, 2002, "Topps Chrome", "", "150", "e"),
  R(4, 2004, "Topps Chrome", "Ring of Honor", "RH-38", "ie"),
  R(4, 2005, "Topps", "", "10", "e"),
  R(4, 2005, "Topps", "Turn Back the Clock", "6", "ie"),
  R(4, 2005, "Topps Chrome", "", "46", "e"),
  R(4, 2006, "Topps", "", "150", "e"),
  R(4, 2006, "Topps Chrome", "", "106", "e"),
  R(4, 2011, "Topps", "", "240", "e"),
  R(4, 2011, "Topps", "", "400", "e"), // base is the Red Jersey; Blue Jersey is a pricier SP
  R(4, 2012, "Topps", "", "440", "e"), // base is the White Jersey; Blue Jersey is an SP
  R(4, 2012, "Prizm", "", "116", "e"),
  R(4, 2013, "Prizm", "", "64", "e"),
  R(4, 2013, "Select", "", "1", "e"),
  R(4, 2015, "Topps Chrome", "", "50", "e"),
  R(4, 2020, "Phoenix", "", "35", "e"),
  R(4, 2020, "Donruss Optic", "", "92", "e"),
  R(4, 2020, "Mosaic", "", "135", "e"),
  R(4, 2020, "Mosaic", "MVPs", "298", "ie"),
];

function slugify(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

function cardName(r: Row): string {
  const [, year, brand, variant, num, flags, serial, who] = r;
  const parts = [`${year} ${brand}`, variant, num ? `#${num}` : "", who ?? "Tom Brady"].filter(Boolean);
  let n = parts.join(" ");
  if (flags.includes("r")) n += " RC";
  if (serial) n += ` /${serial}`;
  return n;
}

export function loadBradyHierarchy(): SeedCard[] {
  return CARDS.map((r): SeedCard => {
    const [tier, year, brand, , num, flags, serial] = r;
    const name = cardName(r);
    return {
      name,
      slug: `brady-${slugify(name)}`,
      tier_id: tier,
      // "Football" keeps these set slugs clear of the basketball sets (e.g. 2018 Panini).
      setName: `${year} ${brand} Football`,
      year,
      manufacturer: MFR[brand] ?? brand,
      card_number: num,
      is_rookie: flags.includes("r"),
      is_insert: flags.includes("i"),
      is_parallel: flags.includes("p"),
      print_run: serial ?? null,
      serial_numbered: serial != null,
      pack_odds: null,
      attributes: flags.includes("e") ? { estimatedTier: true } : {},
      image_url: null,
      image_source: null,
      is_placeholder: false,
    };
  });
}
