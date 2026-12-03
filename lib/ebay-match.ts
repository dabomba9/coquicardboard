// Pure helpers to filter eBay listing titles down to ones that genuinely match a
// given card + grade, so price medians aren't polluted by loosely-matched results.

const STOPWORDS = new Set([
  "the", "and", "of", "a", "michael", "jordan", "mj", "card", "qty", "ser", "h", "r",
  "row", "legacy", "collection", "edition", "nba", "basketball", "chicago", "bulls",
  "kobe", "bryant", "lakers", "los", "angeles",
  // TCDB checklist tags (variant, combo card, error, memorabilia). Sellers never write them.
  "var", "cpc", "uer", "mem",
]);

// Abbreviation → acceptable title substrings (any present = group satisfied).
const SYNONYMS: Record<string, string[]> = {
  pmg: ["pmg", "precious metal gems"],
  rc: ["rc", "rookie"],
  refractor: ["refractor", "refractors"],
  auto: ["auto", "autograph", "signature"],
  bob: ["bob", "roberto"], // early Topps printed "Bob Clemente"; listings say Roberto
};

export function extractYear(name: string): string | null {
  const m = name.match(/\b(19|20)\d{2}\b/);
  return m ? m[0] : null;
}

// Distinctive token groups a matching title must ALL contain (each group = synonyms).
export function requiredTokenGroups(name: string): string[][] {
  const cleaned = name
    .toLowerCase()
    .replace(/\bvar:.*$/, " ")                    // TCDB variant descriptor ("VAR: Gray Back") — sellers phrase it freely
    .replace(/\bsn\d*\b/g, " ")                   // TCDB serial tag ("SN79" = numbered to 79); listings write "/79"
    // Season suffixes go with the year: "1996-97" is one season, not a year plus
    // a 97. Only the slash form was stripped before, and the stray "97" was
    // discarded by the length floor below — so keeping two-digit numbers
    // suddenly turned every "1996-97" card into one requiring "97" in the
    // title, which a listing written "1996 Topps Kobe" does not have.
    .replace(/\b(19|20)\d{2}([-/]\d{2})?\b/g, " ") // years, with season suffix
    .replace(/#[a-z0-9-]+/g, " ")                // card numbers
    .replace(/\/\d+/g, " ")                       // serial /N
    .replace(/\([^)]*\)/g, " ")                   // parentheticals
    .replace(/\b(psa|bgs|sgc|cgc|csg|beckett)\b/g, " ") // grader tokens
    .replace(/[^a-z0-9.\s]/g, " ");

  const groups: string[][] = [];
  const seen = new Set<string>();

  // "Row 2" is the card's identity in Flair Showcase, but neither half survives
  // the loop below: "row" is a stopword (generic alone) and "2" is dropped for
  // being under 3 characters. So every Row of a card collapsed to the same
  // required tokens — the four Flair Showcase Row N #1 Jordans each reduced to
  // [[flair],[showcase]], shared 91-100% of their matched listings, and all
  // priced within $6 of each other off one pool. As a pair it is specific, and
  // sellers do state it: all 27-28 matched listings named a row.
  const row = name.toLowerCase().match(/\brow\s*(\d+)\b/);
  if (row) groups.push([`row ${row[1]}`, `row${row[1]}`]);

  for (const tok of cleaned.split(/\s+/)) {
    const t = tok.trim();
    // Two-digit numbers survive the length floor. "NBA at 50" lost every one of
    // its tokens — "nba" is a stopword, "at" and "50" are too short — so the
    // 1996-97 Topps NBA at 50 parallel reduced to [[topps]], exactly like the
    // base #138 Kobe rookie, and was priced off it: of 28 matched listings only
    // 4 were the parallel. "50" is the one word it has that the base lacks.
    // Single digits stay out: "1" as a required token admits almost anything.
    const isShortNumber = /^\d{2}$/.test(t);
    if ((t.length < 3 && !isShortNumber) || STOPWORDS.has(t) || seen.has(t)) continue;
    seen.add(t);
    groups.push(SYNONYMS[t] ?? [t]);
  }
  return groups;
}

/**
 * Does this title name this exact card number?
 *
 * requiredTokenGroups strips card numbers on purpose: in PRICE comps sellers
 * write them inconsistently, so demanding one throws away valid sales. For
 * IMAGES of a numbered insert set that reasoning inverts — every card in
 * 1998-99 Game Action Silver shares one name, so the number is the only thing
 * separating #G1 from #G30, and without it a single listing matches all thirty.
 *
 * A letter-prefixed number ("G1", "T14") may appear bare or as "#G1". A purely
 * numeric one must carry the "#", since a loose "14" collides with far too much
 * other text in a listing title.
 */
export function titleHasCardNumber(title: string, cardNumber: string | null | undefined): boolean {
  const raw = (cardNumber ?? "").trim().replace(/^#+/, "");
  if (!raw) return false;
  const esc = raw.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const hashOptional = /[a-z]/i.test(raw);
  // Boundaries on both sides so "G1" never matches inside "G10", and "14"
  // never matches inside "140/230" or "1998".
  const re = new RegExp(`(^|[^a-z0-9])${hashOptional ? "#?" : "#"}${esc}([^a-z0-9]|$)`, "i");
  return re.test(title);
}

/** Parallel names that distinguish otherwise identical cards in a set. */
const PARALLEL_WORDS = [
  "silver", "bronze", "gold", "red", "blue", "green",
  "platinum", "black", "purple", "emerald", "sapphire",
];

/**
 * Does the title describe the same VARIANT — parallel and print run?
 *
 * titleHasCardNumber alone is not enough. Game Action exists as Silver /230,
 * Red /2300 and Gold /23, all sharing card numbers G1-G30, so a title reading
 * "Game Action ... #G1" can be any of the three. A web search for the Silver
 * returned exactly that: a Red stamped 0037/2300.
 *
 * Two checks:
 *   - a parallel word in OUR card name must appear in the title
 *   - a print run stated in the title must be OUR print run. Boundaries matter:
 *     a plain substring test for "/230" also matches inside "/2300".
 */
export function titleMatchesVariant(
  title: string,
  name: string,
  printRun: number | null | undefined
): boolean {
  const t = title.toLowerCase();
  const n = name.toLowerCase();

  for (const w of PARALLEL_WORDS) {
    const re = new RegExp(`\\b${w}\\b`);
    if (re.test(n) && !re.test(t)) return false;
  }

  if (printRun) {
    // "137/230" and "0037/2300" both yield the number after the slash.
    const runs = [...t.matchAll(/\/\s?0*(\d{1,6})\b/g)].map((m) => Number(m[1]));
    if (runs.length > 0 && !runs.includes(printRun)) return false;
  }
  return true;
}

// Does a title satisfy the year + every distinctive token group?
export function matchesCard(title: string, year: string | null, groups: string[][]): boolean {
  const t = title.toLowerCase();
  if (year && !t.includes(year)) return false;
  return groups.every((g) => g.some((syn) => tokenPresent(t, syn)));
}

/**
 * A plain substring test is fine for words but wrong for numbers: requiring
 * "50" would be satisfied by "1950", "150" or "$250", which is most of what a
 * card listing contains. Numeric tokens therefore need digit boundaries, so
 * "NBA at 50" and "50th Anniversary" count while "$250" does not.
 */
function tokenPresent(lowerTitle: string, syn: string): boolean {
  if (!/^\d+$/.test(syn)) return lowerTitle.includes(syn);
  return new RegExp(`(^|[^0-9])${syn}([^0-9]|$)`).test(lowerTitle);
}

// Does a listing/search-result title describe this exact card? Same rules as the
// price matcher (year + every distinctive token). Used to vet image candidates:
// a search for an oddball issue often returns the player's common base card.
export function titleMatchesCard(title: string, name: string): boolean {
  return matchesCard(title, extractYear(name), requiredTokenGroups(name));
}

const GRADED_MARKER = /\b(psa|bgs|sgc|cgc|csg|beckett|gem\s?mt|graded|slab)\b/;

// For raw: exclude graded listings. For graded: require the matching grade token.
export function gradeMatches(title: string, gradeKey: string): boolean {
  const t = title.toLowerCase();
  if (gradeKey === "raw") return !GRADED_MARKER.test(t);
  const m = gradeKey.match(/^([A-Za-z]+)(\d+(?:\.\d+)?)$/);
  if (!m) return true;
  const grader = m[1].toLowerCase();
  const num = m[2].replace(".", "\\.");
  if (grader === "psa") return new RegExp(`psa\\s?${num}\\b`).test(t);
  if (grader === "bgs") return new RegExp(`(bgs|beckett)\\s?${num}\\b`).test(t);
  if (grader === "sgc") return new RegExp(`sgc\\s?${num}\\b`).test(t);
  return t.includes(num);
}

export function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : Math.round((s[mid - 1] + s[mid]) / 2);
}

// Listings that pollute card-price medians: lots/multi-card, reprints, customs,
// repacks, group breaks, digital, damaged. Excluded before matching.
const JUNK = new RegExp(
  [
    "\\blots?\\b", "\\bset of\\b", "\\bbundle\\b", "\\brepack\\b", "\\bmystery\\b",
    "\\breprints?\\b", "\\brp\\b", "\\bproxy\\b", "\\bcustom\\b", "\\bnovelty\\b", "\\baceo\\b",
    "\\bdigital\\b", "\\bbreak\\b", "\\bcase\\b", "\\bspot\\b", "\\bread\\b",
    "\\bdamaged\\b", "\\bcreased\\b", "\\bmiscut\\b", "\\bpoor\\b",
    "\\bx\\s?\\d+\\b", "\\b\\d+\\s?x\\b", "\\(\\s?\\d+\\s?\\)", // x3 / 3x / (4) = quantities
  ].join("|"),
  "i"
);

export function isJunkTitle(title: string): boolean {
  return JUNK.test(title);
}

// Drop statistical outliers so one absurd listing can't skew the median.
// >=4 samples: Tukey IQR fence. 3 samples: keep within [0.2x, 5x] of the median.
export function trimOutliers(nums: number[]): number[] {
  if (nums.length < 3) return nums;
  const s = [...nums].sort((a, b) => a - b);
  if (s.length === 3) {
    const m = s[1];
    return s.filter((v) => v >= m * 0.2 && v <= m * 5);
  }
  const q = (p: number) => {
    const idx = (s.length - 1) * p;
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return s[lo] + (s[hi] - s[lo]) * (idx - lo);
  };
  const q1 = q(0.25), q3 = q(0.75), iqr = q3 - q1;
  const lo = q1 - 1.5 * iqr, hi = q3 + 1.5 * iqr;
  const kept = s.filter((v) => v >= lo && v <= hi);
  return kept.length ? kept : s;
}

// From raw listings, keep only confident matches and return a median if we have
// at least `minSamples`; otherwise null (caller keeps the existing/estimated price).
// A listing that names a DIFFERENT card number is a different card. Without this,
// in big single-player sets (Legacy Collection, Living Legend, …) every listing
// from the set matched every card, and a card was "priced" off its neighbours:
// Legacy Collection #1032 got the set-wide ~$9.99 from ~37 listings, none of them
// #1032. Titles with no "#number" at all still count — sellers of rare parallels
// often omit it, and the name's distinctive words already pin the card down.
// Tolerant of "#PF-3" / "PF3"; unnumbered (NNO) cards are not checked.
export function cardNumberPattern(name: string): RegExp | null {
  const num = /#([a-z0-9][a-z0-9-]*)/i.exec(name)?.[1];
  if (!num || /^nno$/i.test(num)) return null;
  const chunks = num.match(/[a-z]+|\d+/gi);
  if (!chunks) return null;
  return new RegExp(`(?<![a-z0-9])${chunks.join("[-\\s.]?")}(?![a-z0-9])`, "i");
}

/** True unless the title names a card number ("#105") and it isn't this card's. */
export function numberConsistent(title: string, number: RegExp | null): boolean {
  if (!number) return true;
  if (number.test(title)) return true;
  return !/#\s?[a-z]*\d/i.test(title); // no "#number" in the title → can't contradict
}

/**
 * `strict` is for serial-numbered cards, where numberConsistent's "a title with
 * no #number can't contradict us" rule is too generous to be safe. A /230 card
 * has at most one or two live listings, so one stray title decides the median:
 * card #3 of MJx Timepieces Bronze priced at $223.23 off a listing for #78
 * ("…BRONZE MICHAEL JORDAN 78" — a bare number, no "#", so it read as
 * unnumbered) plus one untitled-number listing, while the only genuine #3 on
 * eBay was $999.99. Under `strict` a title must name OUR number outright and
 * match the parallel/print run, so a thin set yields no price instead of a
 * confident wrong one.
 */
/**
 * Everything the matcher uses to decide whether a listing is this card.
 *
 * Two cards with the same identity are indistinguishable to it by
 * construction: any title matching one matches the other, so a median built
 * from those listings belongs to the whole group and to no single card.
 */
export function matcherIdentity(
  name: string,
  catalog: string,
  cardNumber: string | null | undefined
): string {
  return [
    catalog,
    (cardNumber ?? "").trim().toLowerCase().replace(/^#+/, ""),
    extractYear(name) ?? "",
    JSON.stringify(requiredTokenGroups(name)),
  ].join("|");
}

/**
 * The cards in `all` that share a matcher identity with another card.
 *
 * 1,824 of 25,212 cards collide this way — "MVP White #NNO Game 1" through
 * "Game 96", "Letter A" through "Letter K", the VAR colour variants whose
 * descriptor requiredTokenGroups strips on purpose because sellers phrase it
 * freely. Eight subsets of 1999-00 Ultimate Victory shared one pool of four
 * listings and were published at the same price to the cent, a "1 of 1" among
 * them at $10.97.
 *
 * Pricing these is not a matching problem to be solved with a stricter rule.
 * The listings do not carry the distinction at all: searched live, not one of
 * the matched titles named a subset. So the honest answer is no price rather
 * than one card's pool attributed to all of them.
 */
export function indistinguishableCardIds(
  all: { id: string; name: string; catalog: string; card_number: string | null }[]
): Set<string> {
  const byIdentity = new Map<string, string[]>();
  for (const c of all) {
    // No number means no sibling group to collide with here.
    if (!c.card_number) continue;
    const key = matcherIdentity(c.name, c.catalog, c.card_number);
    const ids = byIdentity.get(key);
    if (ids) ids.push(c.id);
    else byIdentity.set(key, [c.id]);
  }
  const out = new Set<string>();
  for (const ids of byIdentity.values()) {
    if (ids.length > 1) for (const id of ids) out.add(id);
  }
  return out;
}

export function priceFromListings(
  listings: { title: string; cents: number }[],
  name: string,
  gradeKey: string,
  minSamples = 3,
  strict?: { cardNumber?: string | null; printRun?: number | null }
): { medianCents: number; count: number } | null {
  const year = extractYear(name);
  const groups = requiredTokenGroups(name);
  const number = cardNumberPattern(name);
  const matched = listings
    .filter((l) => l.cents > 0 && !isJunkTitle(l.title) && matchesCard(l.title, year, groups) && gradeMatches(l.title, gradeKey))
    .filter((l) => numberConsistent(l.title, number))
    .filter((l) =>
      !strict ||
      (titleHasCardNumber(l.title, strict.cardNumber) &&
        titleMatchesVariant(l.title, name, strict.printRun))
    )
    .map((l) => l.cents);
  const cleaned = trimOutliers(matched);
  if (cleaned.length < minSamples) return null;
  return { medianCents: median(cleaned), count: cleaned.length };
}
