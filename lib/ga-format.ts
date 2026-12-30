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
