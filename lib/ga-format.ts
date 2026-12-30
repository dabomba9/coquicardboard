// Pure helpers for the admin analytics page: shaping GA4 Data API responses.
// No network or env access here so they can be unit tested.

export type GaRow = { dimensionValues?: { value?: string }[]; metricValues?: { value?: string }[] };
export type GaReport = { rows?: GaRow[] };

export type Parsed = { dims: string[]; mets: number[] };

export function parseRows(report: GaReport | undefined): Parsed[] {
  return (report?.rows ?? []).map((r) => ({
    dims: (r.dimensionValues ?? []).map((d) => d.value ?? ""),
    mets: (r.metricValues ?? []).map((m) => Number(m.value ?? 0) || 0),
  }));
}

// Which part of the site a page path belongs to, for the "traffic by section" table.
const SECTION_LABELS: Record<string, string> = {
  "": "Home",
  "mj-hierarchy": "MJ Hierarchy",
  "mamba-hierarchy": "Mamba Hierarchy",
  "mamba-origins": "Mamba Origins",
  "brady-hierarchy": "Brady Hierarchy",
  "clemente-vault": "Clemente Vault",
  "killebrew-vault": "Killebrew Vault",
  "kobe-vault": "Kobe Vault",
  vault: "Jordan Vault",
  cards: "Card pages",
  sets: "Set pages",
  guides: "Guides",
  glossary: "Glossary",
  compare: "Compare",
  u: "Public profiles",
  es: "Spanish pages",
  login: "Sign in",
};

export function sectionOf(path: string): string {
  const seg = path.split("?")[0].split("/").filter(Boolean)[0] ?? "";
  // /anon/v1/... is the same page served through the CDN rewrite; attribute it to its section.
  if (seg === "anon") return sectionOf("/" + path.split("/").filter(Boolean).slice(2).join("/"));
  return SECTION_LABELS[seg] ?? `/${seg}`;
}

export function groupBySection(pages: Parsed[]): { section: string; views: number; users: number }[] {
  const map = new Map<string, { views: number; users: number }>();
  for (const p of pages) {
    const key = sectionOf(p.dims[0] ?? "");
    const cur = map.get(key) ?? { views: 0, users: 0 };
    cur.views += p.mets[0] ?? 0;
    cur.users += p.mets[1] ?? 0; // summed per page, so an upper bound on users
    map.set(key, cur);
  }
  return [...map.entries()].map(([section, v]) => ({ section, ...v })).sort((a, b) => b.views - a.views);
}

// GA gives dates as YYYYMMDD.
export function gaDateLabel(yyyymmdd: string): string {
  if (!/^\d{8}$/.test(yyyymmdd)) return yyyymmdd;
  const d = new Date(Date.UTC(+yyyymmdd.slice(0, 4), +yyyymmdd.slice(4, 6) - 1, +yyyymmdd.slice(6, 8)));
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
}

export function formatDuration(seconds: number): string {
  const s = Math.round(seconds);
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

export function pctChange(now: number, before: number): number | null {
  if (!before) return null;
  return Math.round(((now - before) / before) * 100);
}

// "Nice" axis maximum and tick values (0, step, 2*step ... max) for a chart's y-axis.
export function niceTicks(maxValue: number, target = 4): { max: number; ticks: number[] } {
  const raw = Math.max(1, maxValue) / target;
  const pow = Math.pow(10, Math.floor(Math.log10(raw)));
  const frac = raw / pow;
  const step = (frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10) * pow;
  const max = Math.ceil(Math.max(1, maxValue) / step) * step;
  const ticks: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) ticks.push(Math.round(v));
  return { max, ticks };
}

// Share of the total as a whole-number percent ("<1" for tiny non-zero shares).
export function shareLabel(value: number, total: number): string {
  if (!total || !value) return "0%";
  const p = (value / total) * 100;
  return p < 1 ? "<1%" : `${Math.round(p)}%`;
}

// ---- Catalog comparison, card pages and eBay clicks -------------------------------------

// Hub page of each catalog. Card pages (/cards/<slug>) can't be attributed to one by path, so
// the comparison counts the hubs themselves — the pages people land on to browse a catalog.
export const CATALOG_HUBS: { path: string; label: string }[] = [
  { path: "mj-hierarchy", label: "MJ Hierarchy" },
  { path: "vault", label: "Jordan Vault" },
  { path: "mamba-hierarchy", label: "Mamba Hierarchy" },
  { path: "mamba-origins", label: "Mamba Origins" },
  { path: "kobe-vault", label: "Kobe Vault" },
  { path: "brady-hierarchy", label: "Brady Hierarchy" },
  { path: "clemente-vault", label: "Clemente Vault" },
  { path: "killebrew-vault", label: "Killebrew Vault" },
];

/** Strip query string and the /anon/v1 CDN rewrite prefix so both URL forms count as one page. */
export function normalizePath(path: string): string {
  let p = path.split("?")[0];
  if (p.startsWith("/anon/v1")) p = p.slice("/anon/v1".length) || "/";
  return p;
}

/** The card slug for a /cards/<slug> path, else null. */
export function cardSlugOf(path: string): string | null {
  const m = normalizePath(path).match(/^\/cards\/([^/]+)\/?$/);
  return m ? decodeURIComponent(m[1]) : null;
}

export type PeriodRow = { path: string; views: number; prevViews: number };

/** Parse a two-date-range report (dims: [path, "date_range_0"|"date_range_1"]) into one row per page. */
export function mergePeriods(rows: Parsed[]): PeriodRow[] {
  const map = new Map<string, PeriodRow>();
  for (const r of rows) {
    const path = normalizePath(r.dims[0] ?? "");
    const cur = map.get(path) ?? { path, views: 0, prevViews: 0 };
    if (r.dims[1] === "date_range_1") cur.prevViews += r.mets[0] ?? 0;
    else cur.views += r.mets[0] ?? 0;
    map.set(path, cur);
  }
  return [...map.values()];
}

export type CatalogRow = { label: string; views: number; prevViews: number; change: number | null };

export function compareCatalogs(pages: PeriodRow[]): CatalogRow[] {
  return CATALOG_HUBS.map(({ path, label }) => {
    const hit = pages.find((p) => p.path === `/${path}`);
    const views = hit?.views ?? 0;
    const prevViews = hit?.prevViews ?? 0;
    return { label, views, prevViews, change: pctChange(views, prevViews) };
  }).sort((a, b) => b.views - a.views);
}

/** Card-page rows only, merged by slug, biggest first. */
export function cardViews(pages: PeriodRow[]): { slug: string; views: number }[] {
  const map = new Map<string, number>();
  for (const p of pages) {
    const slug = cardSlugOf(p.path);
    if (slug) map.set(slug, (map.get(slug) ?? 0) + p.views);
  }
  return [...map.entries()].map(([slug, views]) => ({ slug, views })).sort((a, b) => b.views - a.views);
}

/** Merge per-page ebay_click counts by card slug. */
export function clicksBySlug(rows: Parsed[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const r of rows) {
    const slug = cardSlugOf(r.dims[0] ?? "");
    if (slug) map.set(slug, (map.get(slug) ?? 0) + (r.mets[0] ?? 0));
  }
  return map;
}
