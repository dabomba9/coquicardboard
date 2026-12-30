import { getIndexableCardSlugs, getVaultSets, type IndexableCard } from "@/lib/queries";
import { CATALOGS } from "@/lib/catalogs";
import { isSetPageWorthy } from "@/lib/vault-sets";
import { GUIDES } from "@/data/guides";
import { hasSpanishGuide, spanishGuides } from "@/lib/i18n";
import { GLOSSARY } from "@/data/glossary";

/**
 * The sitemap, as a route handler rather than app/sitemap.ts.
 *
 * It has to render at request time: the card URLs come from Supabase via the
 * service-role client, whose env isn't there during the Vercel build (it would
 * throw "supabaseUrl is required" while prerendering, and the try/catch below
 * would then publish a sitemap of nothing but the static pages). The metadata
 * convention expresses that as `export const dynamic = "force-dynamic"`, and
 * Next's own docs say sitemap.js "is cached by default unless it uses a
 * Request-time API or dynamic config option" — so that opt-out was also opting
 * out of every cache.
 *
 * A Cache-Control rule in next.config did not fix it. That works under `next
 * start` but loses to the platform's own header for a dynamic route: in
 * production the response still came back must-revalidate with x-vercel-cache
 * MISS, so every crawler fetch re-rendered 10,664 URLs. A route handler sets
 * the header on the response itself, which does survive — app/api/catalog
 * proved it the same day, serving HIT with an age of 214.
 *
 * The body is unchanged, down to the XML: same ordering, same fields, lastmod
 * omitted where there isn't one.
 */

const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

// The date the card-page TEMPLATE last changed meaningfully (2026-10-19: "About this
// card" text, per-set related cards). A card's lastmod is the later of this and its
// own updated_at, so a site-wide content change is announced to crawlers truthfully.
// Bump it when the card page changes again; don't bump it otherwise.
const CARD_PAGE_REVISED = "2026-10-19";

type Entry = {
  url: string;
  lastModified?: string;
  changeFrequency: string;
  priority: number;
  /** hreflang alternates (including this URL itself), rendered as xhtml:link elements. */
  alternates?: { hreflang: string; href: string }[];
};

// English + Spanish alternates for one page, each pointing at the other (and the English page as x-default).
const pair = (en: string, es: string) => [
  { hreflang: "en", href: `${base}${en}` },
  { hreflang: "es", href: `${base}${es}` },
  { hreflang: "x-default", href: `${base}${en}` },
];

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function toXml(entries: Entry[]): string {
  const body = entries
    .map((e) =>
      [
        "<url>",
        `<loc>${esc(e.url)}</loc>`,
        ...(e.lastModified ? [`<lastmod>${esc(e.lastModified)}</lastmod>`] : []),
        `<changefreq>${e.changeFrequency}</changefreq>`,
        `<priority>${e.priority}</priority>`,
        ...(e.alternates ?? []).map((a) => `<xhtml:link rel="alternate" hreflang="${esc(a.hreflang)}" href="${esc(a.href)}"/>`),
        "</url>",
      ].join("\n")
    )
    .join("\n");
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${body}\n</urlset>\n`;
}

// Static pages + guides + every card WORTH indexing — one with an image or a real
// eBay price. The other ~19k render a name over a placeholder; submitting them
// spends crawl budget on near-duplicates and drags on the pages that can rank.
// They stay crawlable via the catalog grids and carry noindex,follow.
export async function GET() {
  // Resilient: if the catalog reads fail (e.g. DB unreachable), still emit the
  // static + guide URLs rather than 500 the whole sitemap.
  let cards: IndexableCard[] = [];
  try {
    cards = await getIndexableCardSlugs();
  } catch {
    cards = [];
  }

  const staticPages: Entry[] = [
    { url: `${base}/`, changeFrequency: "weekly", priority: 1, alternates: pair("/", "/es") },
    { url: `${base}/es`, changeFrequency: "weekly", priority: 0.7, alternates: pair("/", "/es") },
    { url: `${base}/mj-hierarchy`, changeFrequency: "weekly", priority: 0.9 },
    { url: `${base}/mamba-hierarchy`, changeFrequency: "weekly", priority: 0.88 },
    { url: `${base}/brady-hierarchy`, changeFrequency: "weekly", priority: 0.88 },
    { url: `${base}/mamba-origins`, changeFrequency: "weekly", priority: 0.85 },
    { url: `${base}/vault`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/kobe-vault`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/clemente-vault`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/killebrew-vault`, changeFrequency: "weekly", priority: 0.8 },
    { url: `${base}/guides`, changeFrequency: "monthly", priority: 0.5, alternates: pair("/guides", "/es/guides") },
    { url: `${base}/es/guides`, changeFrequency: "monthly", priority: 0.4, alternates: pair("/guides", "/es/guides") },
    { url: `${base}/sets`, changeFrequency: "weekly", priority: 0.7 },
    { url: `${base}/glossary`, changeFrequency: "monthly", priority: 0.6 },
    ...GLOSSARY.map((t): Entry => ({ url: `${base}/glossary/${t.slug}`, changeFrequency: "yearly", priority: 0.5 })),
    { url: `${base}/terms`, changeFrequency: "yearly", priority: 0.2 },
    { url: `${base}/privacy`, changeFrequency: "yearly", priority: 0.2 },
  ];

  const guidePages: Entry[] = GUIDES.map((g) => ({
    url: `${base}/guides/${g.slug}`,
    lastModified: g.date,
    changeFrequency: "yearly",
    priority: 0.5,
    ...(hasSpanishGuide(g.slug) ? { alternates: pair(`/guides/${g.slug}`, `/es/guides/${g.slug}`) } : {}),
  }));
  // Spanish editions: each lists both languages, as hreflang requires.
  const guidePagesEs: Entry[] = spanishGuides().map((g) => ({
    url: `${base}/es/guides/${g.slug}`,
    lastModified: g.date,
    changeFrequency: "yearly",
    priority: 0.5,
    alternates: pair(`/guides/${g.slug}`, `/es/guides/${g.slug}`),
  }));

  // Vault set checklists that earn a page (3+ cards, at least one pictured).
  // Pricing isn't counted here — it would mean a price lookup per set; a set
  // with prices but no images still renders, it just isn't advertised.
  let setPages: Entry[] = [];
  try {
    for (const c of CATALOGS.filter((x) => x.kind === "vault" && !x.unlisted)) {
      for (const s of await getVaultSets(c.slug)) {
        if (isSetPageWorthy(s)) {
          setPages.push({
            url: `${base}/sets/${c.slug}/${s.slug}`,
            lastModified: CARD_PAGE_REVISED,
            changeFrequency: "weekly",
            priority: 0.55,
          });
        }
      }
    }
  } catch {
    setPages = [];
  }

  // lastModified comes from cards.updated_at (trigger-maintained), so unchanged
  // cards stop inviting a recrawl every week — floored at CARD_PAGE_REVISED.
  const cardPages: Entry[] = cards.map((c) => ({
    url: `${base}/cards/${c.slug}`,
    lastModified: c.lastModified > CARD_PAGE_REVISED ? c.lastModified : CARD_PAGE_REVISED,
    changeFrequency: "weekly",
    priority: 0.6,
  }));

  const xml = toXml([...staticPages, ...guidePages, ...guidePagesEs, ...setPages, ...cardPages]);

  return new Response(xml, {
    headers: {
      "Content-Type": "application/xml",
      // A day at the edge, a week of stale-while-revalidate. The URL set only
      // moves when cards gain an image or a price, and the reads behind it are
      // already cached for a day.
      "Cache-Control": "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
    },
  });
}
