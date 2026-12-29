// Finds the catalog card a spreadsheet row means. The caller has already narrowed the candidates to the
// right year(s) and card number; this chooses among them using the words in the row (set, player, variant).

export type Candidate = {
  id: string; slug: string; name: string; set_name: string | null; catalog: string | null; year: number | null; card_number: string | null;
  /** Extra words that describe the same card (set by collapseTwins from a duplicate listing in another catalog). */
  alt?: string;
};

const isHierarchy = (c: Candidate) => (c.catalog ?? "").endsWith("-hierarchy");

/**
 * The same printed card can be listed twice: once in a curated hierarchy and once in a vault checklist, with
 * different names (the hierarchy's often leaves out the player). Collectors track the hierarchy copy, so when
 * both match, keep the hierarchy one, lending it the vault listing's words so the row can still be recognized.
 */
export function collapseTwins(cands: Candidate[]): Candidate[] {
  const num = (c: Candidate) => (c.card_number ?? "").trim().replace(/^#/, "").toUpperCase().replace(/^0+(?=\d)/, "");
  const hierarchy = cands.filter(isHierarchy);
  if (hierarchy.length === 0) return cands;
  const absorbed = new Set<Candidate>();
  const alt = new Map<Candidate, string[]>();
  for (const other of cands) {
    if (isHierarchy(other)) continue;
    const words = new Set(tokens(`${other.set_name ?? ""} ${other.name}`));
    // A hierarchy card is this card's twin if it's the same year and number and its set's words all appear in this listing.
    const twins = hierarchy.filter((h) => {
      const hs = tokens(h.set_name ?? "");
      return h.year === other.year && num(h) === num(other) && hs.length > 0 && hs.every((t) => words.has(t));
    });
    if (twins.length === 1) { absorbed.add(other); (alt.get(twins[0]) ?? alt.set(twins[0], []).get(twins[0])!).push(other.name); }
  }
  return cands.filter((c) => !absorbed.has(c)).map((c) => (alt.has(c) ? { ...c, alt: alt.get(c)!.join(" ") } : c));
}

const STOP = new Set(["the", "and", "of", "a", "card", "cards", "rc", "rookie", "no"]);

/** Lower-case words with accents and apostrophes removed; years, bare numbers and filler dropped. */
export function tokens(s: string): string[] {
  return s
    .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .toLowerCase().replace(/['’`]/g, "")
    .split(/[^a-z0-9]+/)
    .filter((t) => t && !STOP.has(t) && !/^\d+$/.test(t));
}

export type MatchResult =
  | { status: "matched"; card: Candidate }
  | { status: "ambiguous"; options: Candidate[] }
  | { status: "none" };

type Described = { name: string; set: string; variant: string };

/**
 * One candidate → matched unless the row describes something clearly different. Several → the best by how
 * much of the row's wording the candidate covers (and how little extra it has), if it clearly wins;
 * otherwise "ambiguous" with the closest few so the user can add a word or a slug.
 */
export function matchCandidates(row: Described, all: Candidate[]): MatchResult {
  const candidates = collapseTwins(all);
  if (candidates.length === 0) return { status: "none" };
  const want = new Set(tokens(`${row.set} ${row.name} ${row.variant}`));

  const scored = candidates.map((c) => {
    const have = new Set(tokens(`${c.set_name ?? ""} ${c.name} ${c.alt ?? ""}`));
    let common = 0;
    for (const t of want) if (have.has(t)) common++;
    const coverage = want.size ? common / want.size : 1;
    const precision = have.size ? common / have.size : 0;
    return { c, coverage, score: 2 * coverage + precision };
  }).sort((a, b) => b.score - a.score || a.c.slug.localeCompare(b.c.slug));

  const best = scored[0];
  if (want.size === 0) {
    return candidates.length === 1 ? { status: "matched", card: best.c } : { status: "ambiguous", options: scored.slice(0, 3).map((s) => s.c) };
  }
  if (best.coverage < (candidates.length === 1 ? 0.3 : 0.4)) return { status: "none" };
  // No set given and equally good cards come from different sets: that's a guess, not a match.
  if (tokens(row.set).length === 0) {
    const tied = scored.filter((x) => Math.abs(x.coverage - best.coverage) < 1e-9);
    if (new Set(tied.map((x) => x.c.set_name)).size > 1) return { status: "ambiguous", options: tied.slice(0, 3).map((x) => x.c) };
  }
  const second = scored[1];
  if (!second || best.score - second.score >= 0.05) return { status: "matched", card: best.c };
  return { status: "ambiguous", options: scored.filter((s) => best.score - s.score < 0.05).slice(0, 3).map((s) => s.c) };
}
