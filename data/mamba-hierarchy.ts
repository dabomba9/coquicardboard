// The Mamba Hierarchy — a curated, career-spanning ranking of Kobe Bryant's most
// significant cards into 4 tiers, mirroring the Michael Jordan Hierarchy. There is NO
// published Kobe hierarchy (Cajun Cardboard's "Mamba Origins" is explicitly NOT a
// hierarchy), so this is our own curation.
//
// Rules: no autographs, no 1/1s, and no high school / pre-NBA cards (the unlicensed
// Score Board, Press Pass, Collector's Edge and Pacific Power issues). Serial-numbered
// cards of any run above 1 are in. Tiers follow what top-grade copies actually sell for
// (Card Ladder, checked 29 Dec 2026): Tier 1 about $50K and up, Tier 2 about $5K–$50K,
// Tier 3 about $500–$5K, Tier 4 below that. Tier 3/4 rows without a checked sale were
// placed by pack odds and print run. Rookie-era rows come from the Mamba Origins
// checklist; later-career rows are curated.
//
// Tiers + assignments are a judgment call and easy to adjust.
//
// SLUGS: every row carries an explicit slug. Rows that existed before the 4-tier rewrite
// keep their original slug (it used to include the array index), so holdings, images
// and links survive. New rows use a name-based slug. Do not reorder or rename slugs.
import type { SeedCard } from "./catalog";

export type MambaTier = { id: number; name: string; slug: string; rank: number; description: string };

export const MAMBA_TIERS: MambaTier[] = [
  { id: 1, name: "Black Mamba", slug: "black-mamba", rank: 1,
    description: "The grails — Kobe's most coveted, valuable, and iconic cards. Top-grade sales of about $50K and up." },
  { id: 2, name: "Mamba Mentality", slug: "mamba-mentality", rank: 2,
    description: "Elite chase cards — premium rookie parallels and key inserts that sell for about $5K–$50K." },
  { id: 3, name: "Purple & Gold", slug: "purple-and-gold", rank: 3,
    description: "Collector favorites — tough inserts, parallels and the better rookie-year cards, about $500–$5K." },
  { id: 4, name: "Foundation", slug: "foundation", rank: 4,
    description: "The foundation — attainable but essential Kobe cards every collection is built on." },
];

type Row = {
  name: string; year: number; set: string; mfr: string; num?: string; slug: string;
  tier: number; rc?: boolean; insert?: boolean; parallel?: boolean; serial?: number;
};

// name is the full descriptive card name; set/mfr drive the set + manufacturer facets.
const CARDS: Row[] = [
  // ───────────────────────── Tier 1 — Black Mamba (grails) ─────────────────────────
  { name: "1996-97 Topps Chrome Refractor #138 Kobe Bryant RC", year: 1996, set: "1996-97 Topps Chrome", mfr: "Topps", num: "138", tier: 1, slug: "mamba-1996-97-topps-chrome-refractor-138-kobe-bryant-rc-138-0", rc: true, parallel: true },
  { name: "1996-97 Bowman's Best Atomic Refractor #R23 Kobe Bryant RC", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "R23", tier: 1, slug: "mamba-1996-97-bowman-s-best-atomic-refractor-r23-kobe-bryant-rc-r23-2", rc: true, parallel: true },
  { name: "1996-97 Finest Refractor #74 Bronze Kobe Bryant RC", year: 1996, set: "1996-97 Finest", mfr: "Topps", num: "74", tier: 1, slug: "mamba-1996-97-finest-refractor-74-bronze-kobe-bryant-rc-74-3", rc: true, parallel: true },
  { name: "1996-97 Finest Gold Refractor #269 Kobe Bryant RC", year: 1996, set: "1996-97 Finest", mfr: "Topps", num: "269", tier: 1, slug: "mamba-1996-97-finest-gold-refractor-269-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Flair Showcase Legacy Collection Row 0 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 1, slug: "mamba-1996-97-flair-showcase-legacy-collection-row-0-31-kobe-bryant-rc-31-4", rc: true, parallel: true, serial: 150 },
  { name: "1996-97 SkyBox Z-Force Zebut Z-peat #3 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Z-Force", mfr: "SkyBox", num: "3", tier: 1, slug: "mamba-1996-97-skybox-z-force-zebut-z-peat-3-kobe-bryant-rc-3-6", rc: true, parallel: true },
  { name: "1996-97 Ultra Gold Medallion #G-52 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "G-52", tier: 1, slug: "mamba-1996-97-ultra-gold-medallion-g-52-kobe-bryant-rc-g-52-21", rc: true, parallel: true },
  { name: "1996-97 E-X2000 Credentials #30 Kobe Bryant RC /499", year: 1996, set: "1996-97 E-X2000", mfr: "SkyBox", num: "30", tier: 1, slug: "mamba-1996-97-e-x2000-credentials-30-kobe-bryant-rc-499", rc: true, parallel: true, serial: 499 },
  { name: "1997-98 Metal Universe Precious Metal Gems Green #81 Kobe Bryant /10", year: 1997, set: "1997-98 Metal Universe", mfr: "Fleer", num: "81", tier: 1, slug: "mamba-1997-98-metal-universe-precious-metal-gems-green-81-kobe-bryant-10", insert: true, parallel: true, serial: 10 },
  { name: "1997-98 Metal Universe Precious Metal Gems Red #81 Kobe Bryant /90", year: 1997, set: "1997-98 Metal Universe", mfr: "Fleer", num: "81", tier: 1, slug: "mamba-1997-98-metal-universe-precious-metal-gems-red-81-kobe-bryant-90", insert: true, parallel: true, serial: 90 },
  { name: "1997-98 Metal Universe Championship Precious Metal Gems #86 Kobe Bryant /50", year: 1997, set: "1997-98 Metal Universe Championship", mfr: "Fleer", num: "86", tier: 1, slug: "mamba-1997-98-metal-universe-championship-precious-metal-gems-86-kobe-bryant-50", insert: true, parallel: true, serial: 50 },
  { name: "1998-99 SkyBox Molten Metal Fusion Titanium #33F Kobe Bryant /40", year: 1998, set: "1998-99 SkyBox Molten Metal", mfr: "SkyBox", num: "33F", tier: 1, slug: "mamba-1998-99-skybox-molten-metal-fusion-titanium-33f-kobe-bryant-40", insert: true, parallel: true, serial: 40 },
  { name: "1997-98 SkyBox E-X2001 Essential Credentials Now #8 Kobe Bryant /8", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "8", tier: 1, slug: "mamba-1997-98-skybox-e-x2001-essential-credentials-now-8-kobe-bryant-8", insert: true, parallel: true, serial: 8 },
  { name: "1997-98 SkyBox E-X2001 Essential Credentials Future #8 Kobe Bryant /73", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "8", tier: 1, slug: "mamba-1997-98-skybox-e-x2001-essential-credentials-future-8-kobe-bryant-73", insert: true, parallel: true, serial: 73 },
  { name: "2008-09 Topps Chrome Gold Refractor #24 Kobe Bryant /50", year: 2008, set: "2008-09 Topps Chrome", mfr: "Topps", num: "24", tier: 1, slug: "mamba-2008-09-topps-chrome-gold-refractor-24-kobe-bryant-50", parallel: true, serial: 50 },
  { name: "2015-16 Panini Prizm Gold #182 Kobe Bryant /10", year: 2015, set: "2015-16 Panini Prizm", mfr: "Panini", num: "182", tier: 1, slug: "mamba-2015-16-panini-prizm-gold-182-kobe-bryant-10", parallel: true, serial: 10 },
  { name: "2013-14 Panini Prizm Gold #1 Kobe Bryant /10", year: 2013, set: "2013-14 Panini Prizm", mfr: "Panini", num: "1", tier: 1, slug: "mamba-2013-14-panini-prizm-gold-1-kobe-bryant-10", parallel: true, serial: 10 },

  { name: "1998-99 SkyBox Thunder Noyz Boyz #3 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Thunder", mfr: "SkyBox", num: "3", tier: 1, slug: "mamba-1998-99-skybox-thunder-noyz-boyz-3-kobe-bryant", insert: true },
  { name: "2018 Panini Kaboom! Gold #KB Kobe Bryant /10", year: 2018, set: "2018 Panini", mfr: "Panini", num: "KB", tier: 1, slug: "mamba-2018-panini-kaboom-gold-kb-kobe-bryant-10", insert: true, parallel: true, serial: 10 },

  // ───────────────────────── Tier 2 — Mamba Mentality (elite chase) ─────────────────────────
  { name: "1996-97 Topps Chrome #138 Kobe Bryant RC", year: 1996, set: "1996-97 Topps Chrome", mfr: "Topps", num: "138", tier: 2, slug: "mamba-1996-97-topps-chrome-138-kobe-bryant-rc-138-1", rc: true },
  { name: "1996-97 Finest Gold #269 Kobe Bryant RC", year: 1996, set: "1996-97 Finest", mfr: "Topps", num: "269", tier: 2, slug: "mamba-1996-97-finest-gold-269-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Flair Showcase Row 0 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 2, slug: "mamba-1996-97-flair-showcase-row-0-31-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Flair Showcase Row 2 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 2, slug: "mamba-1996-97-flair-showcase-row-2-31-kobe-bryant-rc-31-48", rc: true },
  { name: "1996-97 Flair Showcase Legacy Collection Row 1 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 2, slug: "mamba-1996-97-flair-showcase-legacy-collection-row-1-31-kobe-bryant-rc", rc: true, parallel: true, serial: 150 },
  { name: "1996-97 Flair Showcase Legacy Collection Row 2 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 2, slug: "mamba-1996-97-flair-showcase-legacy-collection-row-2-31-kobe-bryant-rc", rc: true, parallel: true, serial: 150 },
  { name: "1996-97 Ultra Gold Medallion #G-266 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "G-266", tier: 2, slug: "mamba-1996-97-ultra-gold-medallion-g-266-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 SkyBox Z-Force Zebut #3 Kobe Bryant", year: 1996, set: "1996-97 SkyBox Z-Force", mfr: "SkyBox", num: "3", tier: 2, slug: "mamba-1996-97-skybox-z-force-zebut-3-kobe-bryant-3-24", insert: true },
  { name: "1996-97 Bowman's Best Picks Atomic Refractor #BP10 Kobe Bryant", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "BP10", tier: 2, slug: "mamba-1996-97-bowman-s-best-picks-atomic-refractor-bp10-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 SkyBox Premium Star Rubies #203 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "203", tier: 2, slug: "mamba-1996-97-skybox-premium-star-rubies-203-kobe-bryant-rc-203-7", rc: true, parallel: true },
  { name: "1996-97 SkyBox Premium Star Rubies #55 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "55", tier: 1, slug: "mamba-1996-97-skybox-premium-star-rubies-55-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Ultra Platinum Medallion #P-52 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "P-52", tier: 1, slug: "mamba-1996-97-ultra-platinum-medallion-p-52-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 E-X2000 #30 Kobe Bryant RC", year: 1996, set: "1996-97 E-X2000", mfr: "SkyBox", num: "30", tier: 2, slug: "mamba-1996-97-e-x2000-30-kobe-bryant-rc-30-23", rc: true },
  { name: "1996-97 E-X2000 Star Date 2000 #3 Kobe Bryant", year: 1996, set: "1996-97 E-X2000", mfr: "SkyBox", num: "3", tier: 2, slug: "mamba-1996-97-e-x2000-star-date-2000-3-kobe-bryant-3-5", rc: true, insert: true },
  { name: "1996-97 Metal Precious Metal #181 Kobe Bryant RC", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "181", tier: 2, slug: "mamba-1996-97-metal-precious-metal-181-kobe-bryant-rc-181-8", rc: true, parallel: true },
  { name: "1996-97 SkyBox Premium New Editions #3 Kobe Bryant", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "3", tier: 2, slug: "mamba-1996-97-skybox-premium-new-editions-3-kobe-bryant", insert: true },
  { name: "1998-99 SkyBox E-X Century Dunk 'N Go Nuts #6 Kobe Bryant", year: 1998, set: "1998-99 SkyBox E-X Century", mfr: "SkyBox", num: "6", tier: 2, slug: "mamba-1998-99-skybox-e-x-century-dunk-n-go-nuts-6-kobe-bryant", insert: true },
  { name: "1997-98 SkyBox E-X2001 Jambalaya #12 Kobe Bryant", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "12", tier: 1, slug: "mamba-1997-98-skybox-e-x2001-jambalaya-12-kobe-bryant", insert: true },
  { name: "1998-99 SkyBox Molten Metal Fusion #33F Kobe Bryant /250", year: 1998, set: "1998-99 SkyBox Molten Metal", mfr: "SkyBox", num: "33F", tier: 2, slug: "mamba-1998-99-skybox-molten-metal-fusion-33f-kobe-bryant-250", insert: true, parallel: true, serial: 250 },
  { name: "1998-99 Topps Chrome Apparitions Refractor #A1 Kobe Bryant /100", year: 1998, set: "1998-99 Topps Chrome", mfr: "Topps", num: "A1", tier: 2, slug: "mamba-1998-99-topps-chrome-apparitions-refractor-a1-kobe-bryant-100", insert: true, parallel: true, serial: 100 },
  { name: "2008-09 Topps Chrome Refractor #24 Kobe Bryant", year: 2008, set: "2008-09 Topps Chrome", mfr: "Topps", num: "24", tier: 2, slug: "mamba-2008-09-topps-chrome-refractor-24-kobe-bryant", parallel: true },
  { name: "2005-06 Topps Chrome Gold Refractor #40 Kobe Bryant /99", year: 2005, set: "2005-06 Topps Chrome", mfr: "Topps", num: "40", tier: 2, slug: "mamba-2005-06-topps-chrome-gold-refractor-40-kobe-bryant-99", parallel: true, serial: 99 },
  { name: "2003-04 Topps Chrome Gold Refractor #36 Kobe Bryant /99", year: 2003, set: "2003-04 Topps Chrome", mfr: "Topps", num: "36", tier: 2, slug: "mamba-2003-04-topps-chrome-gold-refractor-36-kobe-bryant-99", parallel: true, serial: 99 },
  { name: "1998-99 SkyBox E-X Century Essential Credentials Future Kobe Bryant /81", year: 1998, set: "1998-99 SkyBox E-X Century", mfr: "SkyBox", tier: 2, slug: "mamba-1998-99-skybox-e-x-century-essential-credentials-future-kobe-bryant-81", insert: true, parallel: true, serial: 81 },

  { name: "1998-99 SkyBox Premium Intimidation Nation #2 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Premium", mfr: "SkyBox", num: "2", tier: 2, slug: "mamba-1998-99-skybox-premium-intimidation-nation-2-kobe-bryant", insert: true },
  { name: "2018 Panini Kaboom! #KB Kobe Bryant", year: 2018, set: "2018 Panini", mfr: "Panini", num: "KB", tier: 2, slug: "mamba-2018-panini-kaboom-kb-kobe-bryant", insert: true },
  { name: "1999-00 Ultra Millennium Men #4 Kobe Bryant /100", year: 1999, set: "1999-00 Ultra", mfr: "Fleer", num: "4", tier: 2, slug: "mamba-1999-00-ultra-millennium-men-4-kobe-bryant-100", insert: true, serial: 100 },
  { name: "1998-99 SkyBox Premium 3D's #1 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Premium", mfr: "SkyBox", num: "1", tier: 2, slug: "mamba-1998-99-skybox-premium-3d-s-1-kobe-bryant", insert: true },
  { name: "1998-99 SkyBox Premium That's Jam #14 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Premium", mfr: "SkyBox", num: "14", tier: 2, slug: "mamba-1998-99-skybox-premium-that-s-jam-14-kobe-bryant", insert: true },
  { name: "2018 Panini Cornerstones Downtown #20 Kobe Bryant", year: 2018, set: "2018 Panini", mfr: "Panini", num: "20", tier: 2, slug: "mamba-2018-panini-cornerstones-downtown-20-kobe-bryant", insert: true },
  { name: "2008-09 Topps Chrome XFractor #24 Kobe Bryant /288", year: 2008, set: "2008-09 Topps Chrome", mfr: "Topps", num: "24", tier: 2, slug: "mamba-2008-09-topps-chrome-xfractor-24-kobe-bryant-288", parallel: true, serial: 288 },
  { name: "1999-00 Topps Chrome Refractor #125 Kobe Bryant", year: 1999, set: "1999-00 Topps Chrome", mfr: "Topps", num: "125", tier: 2, slug: "mamba-1999-00-topps-chrome-refractor-125-kobe-bryant", parallel: true },
  { name: "2008-09 Topps Chrome Orange Refractor #24 Kobe Bryant /499", year: 2008, set: "2008-09 Topps Chrome", mfr: "Topps", num: "24", tier: 2, slug: "mamba-2008-09-topps-chrome-orange-refractor-24-kobe-bryant-499", parallel: true, serial: 499 },
  { name: "1997-98 Metal Universe Championship Hardware #7 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe Championship", mfr: "Fleer", num: "7", tier: 2, slug: "mamba-1997-98-metal-universe-championship-hardware-7-kobe-bryant", insert: true },
  { name: "1998-99 SkyBox Premium Soul of the Game #6 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Premium", mfr: "SkyBox", num: "6", tier: 2, slug: "mamba-1998-99-skybox-premium-soul-of-the-game-6-kobe-bryant", insert: true },
  { name: "1997-98 Metal Universe Championship Galaxy #3 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe Championship", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1997-98-metal-universe-championship-galaxy-3-kobe-bryant", insert: true },
  { name: "1998-99 Topps Chrome Refractor #68 Kobe Bryant", year: 1998, set: "1998-99 Topps Chrome", mfr: "Topps", num: "68", tier: 2, slug: "mamba-1998-99-topps-chrome-refractor-68-kobe-bryant", parallel: true },
  { name: "1999-00 Topps Gallery Gallery of Heroes #GH3 Kobe Bryant", year: 1999, set: "1999-00 Topps Gallery", mfr: "Topps", num: "GH3", tier: 2, slug: "mamba-1999-00-topps-gallery-gallery-of-heroes-gh3-kobe-bryant", insert: true },

  // ───────────────────────── Tier 3 — Purple & Gold ─────────────────────────
  { name: "1996-97 Bowman's Best Refractor #R23 Kobe Bryant RC", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "R23", tier: 3, slug: "mamba-1996-97-bowman-s-best-refractor-r23-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Bowman's Best Picks Refractor #BP10 Kobe Bryant", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "BP10", tier: 2, slug: "mamba-1996-97-bowman-s-best-picks-refractor-bp10-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 Collector's Choice Mini-Cards Panels Gold #M129 Kobe Bryant", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "M129", tier: 3, slug: "mamba-1996-97-collector-s-choice-mini-cards-panels-gold-m129-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 Finest #74 Bronze Kobe Bryant RC", year: 1996, set: "1996-97 Finest", mfr: "Topps", num: "74", tier: 3, slug: "mamba-1996-97-finest-74-bronze-kobe-bryant-rc-74-17", rc: true },
  { name: "1996-97 Flair Showcase Row 1 #31 Kobe Bryant RC", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "31", tier: 2, slug: "mamba-1996-97-flair-showcase-row-1-31-kobe-bryant-rc-31-47", rc: true, parallel: true },
  { name: "1996-97 Fleer Lucky 13 #13 Kobe Bryant", year: 1996, set: "1996-97 Fleer", mfr: "Fleer", num: "13", tier: 3, slug: "mamba-1996-97-fleer-lucky-13-13-kobe-bryant", insert: true },
  { name: "1996-97 Fleer Rookie Sensations #3 Kobe Bryant", year: 1996, set: "1996-97 Fleer", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1996-97-fleer-rookie-sensations-3-kobe-bryant-3-42", insert: true },
  { name: "1996-97 Hoops Grant's All-Rookies #3 Kobe Bryant", year: 1996, set: "1996-97 Hoops", mfr: "Hoops", num: "3", tier: 3, slug: "mamba-1996-97-hoops-grant-s-all-rookies-3-kobe-bryant", insert: true },
  { name: "1996-97 Metal Freshly Forged #3 Kobe Bryant", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1996-97-metal-freshly-forged-3-kobe-bryant-3-46", insert: true },
  { name: "1996-97 Metal Metal Edge #15 Kobe Bryant", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "15", tier: 3, slug: "mamba-1996-97-metal-metal-edge-15-kobe-bryant", insert: true },
  { name: "1996-97 Metal #181 Kobe Bryant RC", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "181", tier: 3, slug: "mamba-1996-97-metal-181-kobe-bryant-rc-181-22", rc: true },
  { name: "1996-97 SkyBox Premium Rookie Prevue #R-3 Kobe Bryant", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "R-3", tier: 2, slug: "mamba-1996-97-skybox-premium-rookie-prevue-r-3-kobe-bryant-r-3-51", insert: true },
  { name: "1996-97 SkyBox Premium #55 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "55", tier: 3, slug: "mamba-1996-97-skybox-premium-55-kobe-bryant-rc-55-50", rc: true },
  { name: "1996-97 SkyBox Z-Force #142 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Z-Force", mfr: "SkyBox", num: "142", tier: 3, slug: "mamba-1996-97-skybox-z-force-142-kobe-bryant-rc", rc: true },
  { name: "1996-97 SP Premium Collection #PC18 Kobe Bryant", year: 1996, set: "1996-97 SP", mfr: "Upper Deck", num: "PC18", tier: 3, slug: "mamba-1996-97-sp-premium-collection-pc18-kobe-bryant-pc18-52", insert: true },
  { name: "1996-97 Stadium Club Members Only 55 #52 Kobe Bryant RC", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "52", tier: 3, slug: "mamba-1996-97-stadium-club-members-only-55-52-kobe-bryant-rc-52-25", rc: true, parallel: true },
  { name: "1996-97 Stadium Club Rookie Showcase #RS11 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "RS11", tier: 2, slug: "mamba-1996-97-stadium-club-rookie-showcase-rs11-kobe-bryant", insert: true },
  { name: "1996-97 Topps Draft Pick Exchange #DP13 Kobe Bryant", year: 1996, set: "1996-97 Topps", mfr: "Topps", num: "DP13", tier: 2, slug: "mamba-1996-97-topps-draft-pick-exchange-dp13-kobe-bryant", insert: true },
  { name: "1996-97 Topps NBA at 50 #138 Kobe Bryant RC", year: 1996, set: "1996-97 Topps", mfr: "Topps", num: "138", tier: 2, slug: "mamba-1996-97-topps-nba-at-50-138-kobe-bryant-rc-138-40", rc: true, parallel: true },
  { name: "1996-97 Topps Youthquake #YQ15 Kobe Bryant", year: 1996, set: "1996-97 Topps", mfr: "Topps", num: "YQ15", tier: 3, slug: "mamba-1996-97-topps-youthquake-yq15-kobe-bryant", insert: true },
  { name: "1996-97 Ultra Fresh Faces #3 Kobe Bryant", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1996-97-ultra-fresh-faces-3-kobe-bryant-3-44", insert: true },
  { name: "1996-97 Ultra Platinum Medallion #P-266 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "P-266", tier: 2, slug: "mamba-1996-97-ultra-platinum-medallion-p-266-kobe-bryant-rc", rc: true, parallel: true },
  { name: "1996-97 Ultra Rising Stars #2 Kobe Bryant", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "2", tier: 3, slug: "mamba-1996-97-ultra-rising-stars-2-kobe-bryant", insert: true },
  { name: "1997-98 Topps Chrome Refractor #171 Kobe Bryant", year: 1997, set: "1997-98 Topps Chrome", mfr: "Topps", num: "171", tier: 2, slug: "mamba-1997-98-topps-chrome-refractor-171-kobe-bryant", parallel: true },
  { name: "1997-98 SkyBox E-X2001 Gravity Denied #4 Kobe Bryant", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "4", tier: 3, slug: "mamba-1997-98-skybox-e-x2001-gravity-denied-4-kobe-bryant", insert: true },
  { name: "1997-98 Metal Universe Titanium #3 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1997-98-metal-universe-titanium-3-kobe-bryant", insert: true },
  { name: "1998-99 Finest Centurions Refractors #C6 Kobe Bryant /75", year: 1998, set: "1998-99 Finest", mfr: "Topps", num: "C6", tier: 3, slug: "mamba-1998-99-finest-centurions-refractors-c6-kobe-bryant-75", insert: true, parallel: true, serial: 75 },
  { name: "1998-99 Finest Centurions #C6 Kobe Bryant /500", year: 1998, set: "1998-99 Finest", mfr: "Topps", num: "C6", tier: 3, slug: "mamba-1998-99-finest-centurions-c6-kobe-bryant-500", insert: true, serial: 500 },
  { name: "1999-00 Finest Team Finest Gold Refractors #TF18 Kobe Bryant /25", year: 1999, set: "1999-00 Finest", mfr: "Topps", num: "TF18", tier: 3, slug: "mamba-1999-00-finest-team-finest-gold-refractors-tf18-kobe-bryant-25", insert: true, parallel: true, serial: 25 },
  { name: "1999-00 Finest Team Finest Red Refractors #TF18 Kobe Bryant /50", year: 1999, set: "1999-00 Finest", mfr: "Topps", num: "TF18", tier: 3, slug: "mamba-1999-00-finest-team-finest-red-refractors-tf18-kobe-bryant-50", insert: true, parallel: true, serial: 50 },
  { name: "1999-00 Finest Dunk Masters Refractors #DM1 Kobe Bryant /150", year: 1999, set: "1999-00 Finest", mfr: "Topps", num: "DM1", tier: 3, slug: "mamba-1999-00-finest-dunk-masters-refractors-dm1-kobe-bryant-150", insert: true, parallel: true, serial: 150 },
  { name: "1999-00 E-X E-Xceptional Blue #10XC Kobe Bryant /250", year: 1999, set: "1999-00 E-X", mfr: "SkyBox", num: "10XC", tier: 3, slug: "mamba-1999-00-e-x-e-xceptional-blue-10xc-kobe-bryant-250", insert: true, parallel: true, serial: 250 },
  { name: "2003-04 Topps Chrome Refractor #36 Kobe Bryant", year: 2003, set: "2003-04 Topps Chrome", mfr: "Topps", num: "36", tier: 3, slug: "mamba-2003-04-topps-chrome-refractor-36-kobe-bryant", parallel: true },
  { name: "2005-06 Topps Chrome Hardwood Heroics Refractors #HH-KB Kobe Bryant /99", year: 2005, set: "2005-06 Topps Chrome", mfr: "Topps", num: "HH-KB", tier: 3, slug: "mamba-2005-06-topps-chrome-hardwood-heroics-refractors-hh-kb-kobe-bryant-99-hh-kb-34", insert: true, parallel: true, serial: 99 },
  { name: "2005-06 Topps Chrome Hardwood Heroics X-Fractors #HH-KB Kobe Bryant /25", year: 2005, set: "2005-06 Topps Chrome", mfr: "Topps", num: "HH-KB", tier: 3, slug: "mamba-2005-06-topps-chrome-hardwood-heroics-x-fractors-hh-kb-kobe-bryant-25", insert: true, parallel: true, serial: 25 },
  { name: "2007-08 Topps Chrome Refractor #24 Kobe Bryant /999", year: 2007, set: "2007-08 Topps Chrome", mfr: "Topps", num: "24", tier: 2, slug: "mamba-2007-08-topps-chrome-refractor-24-kobe-bryant-24-36", parallel: true, serial: 999 },
  { name: "2012-13 Panini Prizm Downtown Bound Prizms Gold #6 Kobe Bryant /10", year: 2012, set: "2012-13 Panini Prizm", mfr: "Panini", num: "6", tier: 3, slug: "mamba-2012-13-panini-prizm-downtown-bound-prizms-gold-6-kobe-bryant-10", insert: true, parallel: true, serial: 10 },
  { name: "2013-14 Panini Prizm Brilliance Prizms Gold #9 Kobe Bryant /10", year: 2013, set: "2013-14 Panini Prizm", mfr: "Panini", num: "9", tier: 3, slug: "mamba-2013-14-panini-prizm-brilliance-prizms-gold-9-kobe-bryant-10", insert: true, parallel: true, serial: 10 },
  { name: "2014-15 Panini Prizm Gold #136 Kobe Bryant /10", year: 2014, set: "2014-15 Panini Prizm", mfr: "Panini", num: "136", tier: 3, slug: "mamba-2014-15-panini-prizm-prizms-gold-15-kobe-bryant-10-15-38", parallel: true, serial: 10 },

  { name: "1999-00 SkyBox Apex Cutting Edge #5CE Kobe Bryant", year: 1999, set: "1999-00 SkyBox Apex", mfr: "SkyBox", num: "5CE", tier: 3, slug: "mamba-1999-00-skybox-apex-cutting-edge-5ce-kobe-bryant", insert: true },
  { name: "1997 Topps Chrome Destiny Refractor #D5 Kobe Bryant", year: 1997, set: "1997-98 Topps Chrome", mfr: "Topps", num: "D5", tier: 3, slug: "mamba-1997-topps-chrome-destiny-refractor-d5-kobe-bryant", insert: true, parallel: true },
  { name: "1997-98 Metal Universe Platinum Portrait #3 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe", mfr: "Fleer", num: "3", tier: 3, slug: "mamba-1997-98-metal-universe-platinum-portrait-3-kobe-bryant", insert: true },
  { name: "1998-99 Topps Chrome #68 Kobe Bryant", year: 1998, set: "1998-99 Topps Chrome", mfr: "Topps", num: "68", tier: 3, slug: "mamba-1998-99-topps-chrome-68-kobe-bryant" },
  { name: "1999-00 Topps Chrome #125 Kobe Bryant", year: 1999, set: "1999-00 Topps Chrome", mfr: "Topps", num: "125", tier: 3, slug: "mamba-1999-00-topps-chrome-125-kobe-bryant" },
  { name: "2007-08 Topps Chrome #24 Kobe Bryant", year: 2007, set: "2007-08 Topps Chrome", mfr: "Topps", num: "24", tier: 3, slug: "mamba-2007-08-topps-chrome-24-kobe-bryant" },

  // ───────────────────────── Tier 4 — Foundation ─────────────────────────
  { name: "1996-97 Bowman's Best Picks #BP10 Kobe Bryant", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "BP10", tier: 3, slug: "mamba-1996-97-bowman-s-best-picks-bp10-kobe-bryant", insert: true },
  { name: "1996-97 Bowman's Best #R23 Kobe Bryant RC", year: 1996, set: "1996-97 Bowman's Best", mfr: "Topps", num: "R23", tier: 3, slug: "mamba-1996-97-bowman-s-best-r23-kobe-bryant-rc-r23-16", rc: true },
  { name: "1996-97 Collector's Choice Mini-Cards Panels #M129 Kobe Bryant", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "M129", tier: 4, slug: "mamba-1996-97-collector-s-choice-mini-cards-panels-m129-kobe-bryant", insert: true },
  { name: "1996-97 Collector's Choice One on One Jumbo #6 Kobe Bryant", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "6", tier: 4, slug: "mamba-1996-97-collector-s-choice-one-on-one-jumbo-6-kobe-bryant", insert: true },
  { name: "1996-97 Collector's Choice #267 Kobe Bryant RC", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "267", tier: 4, slug: "mamba-1996-97-collector-s-choice-267-kobe-bryant-rc-267-28", rc: true },
  { name: "1996-97 Collector's Choice #361 Rookie Class Kobe Bryant RC", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "361", tier: 4, slug: "mamba-1996-97-collector-s-choice-361-rookie-class-kobe-bryant-rc-361-57", rc: true },
  { name: "1996-97 Collector's Choice Lakers #L1 Kobe Bryant", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "L1", tier: 4, slug: "mamba-1996-97-collector-s-choice-lakers-l1-kobe-bryant" },
  { name: "1996-97 Collector's Choice Lakers #LA2 Kobe Bryant", year: 1996, set: "1996-97 Collector's Choice", mfr: "Upper Deck", num: "LA2", tier: 4, slug: "mamba-1996-97-collector-s-choice-lakers-la2-kobe-bryant" },
  { name: "1996-97 Crown Pro Stickers #R5 Kobe Bryant", year: 1996, set: "1996-97 Crown Pro", mfr: "Crown Pro", num: "R5", tier: 4, slug: "mamba-1996-97-crown-pro-stickers-r5-kobe-bryant" },
  { name: "1996-97 Flair Showcase Class of '96 #4 Kobe Bryant", year: 1996, set: "1996-97 Flair Showcase", mfr: "Fleer", num: "4", tier: 2, slug: "mamba-1996-97-flair-showcase-class-of-96-4-kobe-bryant-4-49", insert: true },
  { name: "1996-97 Fleer #203 Kobe Bryant RC", year: 1996, set: "1996-97 Fleer", mfr: "Fleer", num: "203", tier: 3, slug: "mamba-1996-97-fleer-203-kobe-bryant-rc-203-19", rc: true },
  { name: "1996-97 Fleer European #233 Kobe Bryant RC", year: 1996, set: "1996-97 Fleer", mfr: "Fleer", num: "233", tier: 4, slug: "mamba-1996-97-fleer-european-233-kobe-bryant-rc", rc: true },
  { name: "1996-97 Fleer Sprite #17 Kobe Bryant", year: 1996, set: "1996-97 Fleer", mfr: "Fleer", num: "17", tier: 4, slug: "mamba-1996-97-fleer-sprite-17-kobe-bryant" },
  { name: "1996-97 Hoops Rookies #3 Kobe Bryant", year: 1996, set: "1996-97 Hoops", mfr: "Hoops", num: "3", tier: 3, slug: "mamba-1996-97-hoops-rookies-3-kobe-bryant-3-55", insert: true },
  { name: "1996-97 Hoops #281 Kobe Bryant RC", year: 1996, set: "1996-97 Hoops", mfr: "Hoops", num: "281", tier: 3, slug: "mamba-1996-97-hoops-281-kobe-bryant-rc-281-29", rc: true },
  { name: "1996-97 Hoops Lakers Team Sheet #NNO Kobe Bryant", year: 1996, set: "1996-97 Hoops", mfr: "Hoops", num: "NNO", tier: 4, slug: "mamba-1996-97-hoops-lakers-team-sheet-nno-kobe-bryant" },
  { name: "1996-97 Metal Cyber-Metal #5 Kobe Bryant", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "5", tier: 2, slug: "mamba-1996-97-metal-cyber-metal-5-kobe-bryant-5-45", insert: true },
  { name: "1996-97 Metal #137 Fresh Foundations Kobe Bryant", year: 1996, set: "1996-97 Metal", mfr: "Fleer", num: "137", tier: 3, slug: "mamba-1996-97-metal-137-fresh-foundations-kobe-bryant", rc: true },
  { name: "1996-97 SkyBox Premium #203 Kobe Bryant RC", year: 1996, set: "1996-97 SkyBox Premium", mfr: "SkyBox", num: "203", tier: 3, slug: "mamba-1996-97-skybox-premium-203-kobe-bryant-rc", rc: true },
  { name: "1996-97 SP Premier Prospects Box Set #134 Kobe Bryant RC", year: 1996, set: "1996-97 SP", mfr: "Upper Deck", num: "134", tier: 4, slug: "mamba-1996-97-sp-134-premier-prospects-kobe-bryant-rc-134-26", rc: true },
  { name: "1996-97 SP #134 Kobe Bryant RC", year: 1996, set: "1996-97 SP", mfr: "Upper Deck", num: "134", tier: 3, slug: "mamba-1996-97-sp-134-kobe-bryant-rc-134-9", rc: true },
  { name: "1996-97 Stadium Club Members Only Rookie Showcase #RS11 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "RS11", tier: 4, slug: "mamba-1996-97-stadium-club-members-only-rookie-showcase-rs11-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 Stadium Club Members Only Rookies I #R12 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "R12", tier: 4, slug: "mamba-1996-97-stadium-club-members-only-rookies-i-r12-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 Stadium Club Members Only Rookies II #R9 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "R9", tier: 4, slug: "mamba-1996-97-stadium-club-members-only-rookies-ii-r9-kobe-bryant", insert: true, parallel: true },
  { name: "1996-97 Stadium Club Rookies 1 #R12 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "R12", tier: 3, slug: "mamba-1996-97-stadium-club-rookies-1-r12-kobe-bryant-r12-56", insert: true },
  { name: "1996-97 Stadium Club Rookies II #R9 Kobe Bryant", year: 1996, set: "1996-97 Stadium Club", mfr: "Topps", num: "R9", tier: 3, slug: "mamba-1996-97-stadium-club-rookies-ii-r9-kobe-bryant", insert: true },
  { name: "1996-97 Topps #138 Kobe Bryant RC", year: 1996, set: "1996-97 Topps", mfr: "Topps", num: "138", tier: 3, slug: "mamba-1996-97-topps-138-kobe-bryant-rc-138-41", rc: true },
  { name: "1996-97 Topps Chrome Youthquake #YQ15 Kobe Bryant", year: 1996, set: "1996-97 Topps Chrome", mfr: "Topps", num: "YQ15", tier: 2, slug: "mamba-1996-97-topps-chrome-youthquake-yq15-kobe-bryant-yq15-18", insert: true },
  { name: "1996-97 Ultra All-Rookies #3 Kobe Bryant", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1996-97-ultra-all-rookies-3-kobe-bryant-3-43", insert: true },
  { name: "1996-97 Ultra #266 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "266", tier: 3, slug: "mamba-1996-97-ultra-266-kobe-bryant-rc", rc: true },
  { name: "1996-97 Ultra #52 Kobe Bryant RC", year: 1996, set: "1996-97 Ultra", mfr: "Fleer", num: "52", tier: 3, slug: "mamba-1996-97-ultra-52-kobe-bryant-rc-52-20", rc: true },
  { name: "1996-97 Upper Deck Rookie Exclusives #R10 Kobe Bryant", year: 1996, set: "1996-97 Upper Deck", mfr: "Upper Deck", num: "R10", tier: 3, slug: "mamba-1996-97-upper-deck-rookie-exclusives-r10-kobe-bryant-r10-53", insert: true },
  { name: "1996-97 Upper Deck Rookie Exclusives Uncut Sheet Singles #R10 Kobe Bryant", year: 1996, set: "1996-97 Upper Deck", mfr: "Upper Deck", num: "R10", tier: 4, slug: "mamba-1996-97-upper-deck-rookie-exclusives-uncut-sheet-singles-r10-kobe-bryant", insert: true },
  { name: "1996-97 Upper Deck #148 Kobe Bryant", year: 1996, set: "1996-97 Upper Deck", mfr: "Upper Deck", num: "148", tier: 4, slug: "mamba-1996-97-upper-deck-148-kobe-bryant" },
  { name: "1996-97 Upper Deck #58 Kobe Bryant RC", year: 1996, set: "1996-97 Upper Deck", mfr: "Upper Deck", num: "58", tier: 3, slug: "mamba-1996-97-upper-deck-58-kobe-bryant-rc-58-27", rc: true },
  { name: "1996-97 Upper Deck UD3 #19 Kobe Bryant RC", year: 1996, set: "1996-97 UD3", mfr: "Upper Deck", num: "19", tier: 3, slug: "mamba-1996-97-upper-deck-ud3-19-kobe-bryant-rc-19-54", rc: true },
  { name: "1996-97 Upper Deck UD3 #43 Kobe Bryant RC", year: 1996, set: "1996-97 UD3", mfr: "Upper Deck", num: "43", tier: 3, slug: "mamba-1996-97-upper-deck-ud3-43-kobe-bryant-rc", rc: true },
  { name: "1996-97 Sports Illustrated for Kids Jumbo #59 Kobe Bryant", year: 1996, set: "1996-97 SI for Kids", mfr: "SI for Kids", num: "59", tier: 4, slug: "mamba-1996-97-sports-illustrated-for-kids-jumbo-59-kobe-bryant" },
  { name: "1996-97 Kenner SkyBox Starting Lineup Extended Series #55 Kobe Bryant", year: 1996, set: "1996-97 Starting Lineup", mfr: "Kenner", num: "55", tier: 4, slug: "mamba-1996-97-kenner-skybox-starting-lineup-extended-series-55-kobe-bryant" },
  { name: "1997-98 Topps Chrome #171 Kobe Bryant", year: 1997, set: "1997-98 Topps Chrome", mfr: "Topps", num: "171", tier: 3, slug: "mamba-1997-98-topps-chrome-171-kobe-bryant-171-60" },
  { name: "1997-98 SkyBox E-X2001 Star Date 2001 #3 Kobe Bryant", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "3", tier: 2, slug: "mamba-1997-98-skybox-e-x2001-star-date-2001-3-kobe-bryant", insert: true },
  { name: "1997-98 SkyBox E-X2001 #8 Kobe Bryant", year: 1997, set: "1997-98 SkyBox E-X2001", mfr: "SkyBox", num: "8", tier: 4, slug: "mamba-1997-98-skybox-e-x2001-8-kobe-bryant" },
  { name: "1997-98 Metal Universe Planet Metal #3 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe", mfr: "Fleer", num: "3", tier: 2, slug: "mamba-1997-98-metal-universe-planet-metal-3-kobe-bryant", insert: true },
  { name: "1997-98 Metal Universe Championship #86 Kobe Bryant", year: 1997, set: "1997-98 Metal Universe Championship", mfr: "Fleer", num: "86", tier: 3, slug: "mamba-1997-98-metal-universe-championship-23-kobe-bryant-23-61" },
  { name: "1998-99 Topps Chrome Apparitions #A1 Kobe Bryant", year: 1998, set: "1998-99 Topps Chrome", mfr: "Topps", num: "A1", tier: 3, slug: "mamba-1998-99-topps-chrome-apparitions-a1-kobe-bryant", insert: true },
  { name: "1998-99 SkyBox Molten Metal #133 Kobe Bryant", year: 1998, set: "1998-99 SkyBox Molten Metal", mfr: "SkyBox", num: "133", tier: 4, slug: "mamba-1998-99-skybox-molten-metal-6-kobe-bryant-6-62" },
  { name: "1999-00 SP Authentic #38 Kobe Bryant", year: 1999, set: "1999-00 SP Authentic", mfr: "Upper Deck", num: "38", tier: 4, slug: "mamba-1999-00-sp-authentic-34-kobe-bryant-34-63" },
  { name: "1999-00 Topps Chrome All-Etch #AE15 Kobe Bryant", year: 1999, set: "1999-00 Topps Chrome", mfr: "Topps", num: "AE15", tier: 4, slug: "mamba-1999-00-topps-chrome-all-etch-ae15-kobe-bryant", insert: true },
  { name: "2000-01 Fleer Showcase #55 Kobe Bryant", year: 2000, set: "2000-01 Fleer Showcase", mfr: "Fleer", num: "55", tier: 4, slug: "mamba-2000-01-fleer-showcase-55-kobe-bryant-55-64" },
  { name: "2001-02 Upper Deck MVP #74 Kobe Bryant", year: 2001, set: "2001-02 Upper Deck MVP", mfr: "Upper Deck", num: "74", tier: 4, slug: "mamba-2001-02-upper-deck-mvp-74-kobe-bryant-74-65" },
  { name: "2003-04 Topps Chrome #36 Kobe Bryant", year: 2003, set: "2003-04 Topps Chrome", mfr: "Topps", num: "36", tier: 4, slug: "mamba-2003-04-topps-chrome-36-kobe-bryant-36-66" },
  { name: "2007-08 Topps #24 Kobe Bryant", year: 2007, set: "2007-08 Topps", mfr: "Topps", num: "24", tier: 4, slug: "mamba-2007-08-topps-24-kobe-bryant-24-67" },
  { name: "2008-09 Topps Chrome #24 Kobe Bryant", year: 2008, set: "2008-09 Topps Chrome", mfr: "Topps", num: "24", tier: 3, slug: "mamba-2008-09-topps-chrome-168-kobe-bryant-168-68" },
  { name: "2009-10 Panini Prestige #46 Kobe Bryant", year: 2009, set: "2009-10 Panini Prestige", mfr: "Panini", num: "46", tier: 4, slug: "mamba-2009-10-panini-2-kobe-bryant-2-69" },
  { name: "2012-13 Panini Prizm #24 Kobe Bryant", year: 2012, set: "2012-13 Panini Prizm", mfr: "Panini", num: "24", tier: 4, slug: "mamba-2012-13-panini-prizm-24-kobe-bryant-24-70" },
  { name: "2014-15 Panini Prizm #136 Kobe Bryant", year: 2014, set: "2014-15 Panini Prizm", mfr: "Panini", num: "136", tier: 4, slug: "mamba-2014-15-panini-prizm-15-kobe-bryant-15-71" },
  { name: "2015-16 Panini Prizm #182 Kobe Bryant", year: 2015, set: "2015-16 Panini Prizm", mfr: "Panini", num: "182", tier: 4, slug: "mamba-2015-16-panini-prizm-156-kobe-bryant-156-72" },
  { name: "2018-19 Panini Prizm Choice Blue Yellow Green #15 Kobe Bryant", year: 2018, set: "2018-19 Panini Prizm", mfr: "Panini", num: "15", tier: 4, slug: "mamba-2018-19-panini-prizm-choice-blue-yellow-green-15-kobe-bryant", parallel: true },
  { name: "2018-19 Panini Donruss Optic Express Lane #5 Kobe Bryant", year: 2018, set: "2018-19 Panini Donruss Optic", mfr: "Panini", num: "5", tier: 4, slug: "mamba-2018-19-panini-donruss-optic-16-kobe-bryant-16-73", insert: true },
  { name: "2019-20 Panini Donruss Optic Winner Stays #12 Kobe Bryant", year: 2019, set: "2019-20 Panini Donruss Optic", mfr: "Panini", num: "12", tier: 4, slug: "mamba-2019-20-panini-donruss-16-kobe-bryant-16-74", insert: true },
  { name: "2019-20 Panini Donruss Optic Rainmakers #19 Kobe Bryant", year: 2019, set: "2019-20 Panini Donruss Optic", mfr: "Panini", num: "19", tier: 4, slug: "mamba-2019-20-panini-mosaic-8-kobe-bryant-8-39", insert: true },

];

// Cards from the previous 3-tier list that are no longer in the hierarchy (autographs, the
// 1/1, unlicensed pre-NBA issues, and the Downtown Bound inserts). The seed moves these to
// the Kobe Vault catalog instead of deleting them, so anyone holding one keeps it.
export const RETIRED_MAMBA_SLUGS: string[] = [
  "mamba-2003-04-upper-deck-exquisite-collection-emblems-of-endorsement-em-kb-kobe-bryant-auto-15-em-kb-10",
  "mamba-2006-07-upper-deck-exquisite-collection-logoman-autographs-dual-magic-kobe-1-1-adl-mk-11",
  "mamba-2012-13-panini-immaculate-collection-autographed-patches-ap-kb-kobe-bryant-auto-100-ap-kb-12",
  "mamba-2013-14-panini-flawless-patch-autographs-pa-kb-kobe-bryant-auto-25-pa-kb-13",
  "mamba-2016-17-panini-national-treasures-signatures-13-kobe-bryant-auto-35-13-14",
  "mamba-2012-13-panini-prizm-downtown-bound-6-kobe-bryant-6-15",
  "mamba-1996-press-pass-autographs-nno-kobe-bryant-auto-nno-30",
  "mamba-1996-score-board-autographed-autographs-nno-kobe-bryant-auto-nno-31",
  "mamba-2003-04-upper-deck-exquisite-collection-limited-logos-ll-kb-kobe-bryant-auto-75-ll-kb-32",
  "mamba-2003-04-upper-deck-exquisite-collection-noble-nameplates-nn-kb-kobe-bryant-auto-25-nn-kb-33",
  "mamba-2015-16-panini-flawless-star-swatch-signatures-sr-kb-kobe-bryant-auto-25-sr-kb-35",
  "mamba-2012-13-panini-prizm-downtown-bound-prizms-6-kobe-bryant-6-37",
  "mamba-1996-97-pacific-power-pp-6-kobe-bryant-rc-pp-6-58",
  "mamba-1996-97-score-board-frontier-phone-card-9-kobe-bryant-999-9-59",
];

export function loadMambaHierarchy(): SeedCard[] {
  return CARDS.map((c): SeedCard => ({
    name: c.name,
    slug: c.slug,
    tier_id: c.tier,
    setName: c.set,
    year: c.year,
    manufacturer: c.mfr,
    card_number: c.num,
    is_rookie: !!c.rc,
    is_insert: !!c.insert,
    is_parallel: !!c.parallel,
    print_run: c.serial ?? null,
    serial_numbered: c.serial != null,
    pack_odds: null,
    attributes: {},
    image_url: null,
    image_source: null,
    is_placeholder: false,
  }));
}
