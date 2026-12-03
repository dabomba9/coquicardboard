import { describe, it, expect } from "vitest";
import {
  requiredTokenGroups, matchesCard, gradeMatches, median, priceFromListings, extractYear,
  matcherIdentity, indistinguishableCardIds,
  isJunkTitle, trimOutliers, titleMatchesCard, cardNumberPattern, numberConsistent,
} from "@/lib/ebay-match";

const NAME = "1997 Metal Universe PMG Green #23 /10";

describe("requiredTokenGroups", () => {
  it("keeps distinctive tokens, drops year/number/player, expands PMG", () => {
    const g = requiredTokenGroups(NAME);
    const flat = g.map((x) => x.join("|"));
    expect(flat).toContain("metal");
    expect(flat).toContain("universe");
    expect(flat).toContain("green");
    expect(flat).toContain("pmg|precious metal gems");
    expect(flat.join(" ")).not.toMatch(/1997|jordan|"23"/);
  });
});

describe("matchesCard", () => {
  const year = extractYear(NAME);
  const groups = requiredTokenGroups(NAME);
  it("matches a real PMG Green listing (with full 'Precious Metal Gems')", () => {
    expect(matchesCard("1997-98 Metal Universe Michael Jordan Precious Metal Gems Green #23 PSA 9", year, groups)).toBe(true);
  });
  it("rejects a generic Metal Universe base listing (no PMG/green)", () => {
    expect(matchesCard("1997 Metal Universe Michael Jordan #23 PSA 10", year, groups)).toBe(false);
  });
  it("rejects the wrong color (Red)", () => {
    expect(matchesCard("1997 Metal Universe Precious Metal Gems Red #23 PSA 9", year, groups)).toBe(false);
  });
  it("requires the year", () => {
    expect(matchesCard("Metal Universe Precious Metal Gems Green Jordan", year, groups)).toBe(false);
  });
});

describe("gradeMatches", () => {
  it("raw excludes graded listings", () => {
    expect(gradeMatches("1997 Metal Universe Jordan raw", "raw")).toBe(true);
    expect(gradeMatches("1997 Metal Universe Jordan PSA 10", "raw")).toBe(false);
  });
  it("PSA10 requires psa 10", () => {
    expect(gradeMatches("… Jordan PSA 10 Gem Mint", "PSA10")).toBe(true);
    expect(gradeMatches("… Jordan PSA 9", "PSA10")).toBe(false);
  });
  it("BGS9.5 matches bgs/beckett 9.5", () => {
    expect(gradeMatches("… Jordan BGS 9.5", "BGS9.5")).toBe(true);
    expect(gradeMatches("… Jordan Beckett 9.5", "BGS9.5")).toBe(true);
    expect(gradeMatches("… Jordan BGS 9", "BGS9.5")).toBe(false);
  });
});

describe("median", () => {
  it("odd and even", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([10, 20, 30, 40])).toBe(25);
  });
});

describe("priceFromListings", () => {
  const listings = [
    { title: "1997 Metal Universe Precious Metal Gems Green #23 PSA 9 Jordan", cents: 60000_00 },
    { title: "1997-98 Metal Universe PMG Green Jordan PSA 9", cents: 64000_00 },
    { title: "1997 Metal Universe PMG Green PSA 9 Michael Jordan", cents: 62000_00 },
    { title: "1997 Metal Universe Jordan #23 PSA 9 (base, not PMG)", cents: 900_00 }, // excluded (no pmg/green)
  ];
  it("returns median of matching listings only when ≥ minSamples", () => {
    const r = priceFromListings(listings, NAME, "PSA9", 3);
    expect(r).not.toBeNull();
    expect(r!.count).toBe(3);
    expect(r!.medianCents).toBe(62000_00); // base $900 excluded
  });
  it("returns null when too few confident matches", () => {
    expect(priceFromListings(listings.slice(0, 1), NAME, "PSA9", 3)).toBeNull();
  });

  it("excludes lot/reprint/custom listings before pricing", () => {
    const noisy = [
      ...listings.slice(0, 3),
      { title: "1997 Metal Universe PMG Green PSA 9 Jordan LOT of 3", cents: 5000_00 },
      { title: "1997 Metal Universe PMG Green PSA 9 Jordan REPRINT", cents: 50_00 },
      { title: "Custom 1997 Metal Universe PMG Green PSA 9 Jordan", cents: 30_00 },
    ];
    const r = priceFromListings(noisy, NAME, "PSA9", 3);
    expect(r!.count).toBe(3); // only the 3 genuine comps survive
    expect(r!.medianCents).toBe(62000_00);
  });

  it("trims an extreme outlier so it can't skew the median", () => {
    const withOutlier = [
      { title: "1997 Metal Universe PMG Green PSA 9 Jordan", cents: 60000_00 },
      { title: "1997-98 Metal Universe PMG Green Jordan PSA 9", cents: 61000_00 },
      { title: "1997 Metal Universe PMG Green PSA 9 Michael Jordan", cents: 62000_00 },
      { title: "1997 Metal Universe PMG Green PSA 9 Jordan", cents: 63000_00 },
      { title: "1997 Metal Universe PMG Green PSA 9 Jordan", cents: 5_000000_00 }, // absurd
    ];
    const r = priceFromListings(withOutlier, NAME, "PSA9", 3);
    expect(r!.count).toBe(4); // the $5M listing dropped
    expect(r!.medianCents).toBeLessThan(70000_00);
  });
});

describe("isJunkTitle", () => {
  it("flags lots/reprints/customs/breaks/quantities", () => {
    for (const t of ["Jordan lot of 5", "Jordan RC reprint", "custom Jordan card",
      "Jordan case break spot", "Jordan PSA 9 x3", "Jordan (4) cards"]) {
      expect(isJunkTitle(t)).toBe(true);
    }
  });
  it("passes a normal single-card title", () => {
    expect(isJunkTitle("1986 Fleer #57 Michael Jordan RC PSA 9")).toBe(false);
  });
});

describe("trimOutliers", () => {
  it("keeps small sets and drops far outliers via IQR", () => {
    expect(trimOutliers([100, 110, 120, 130, 9999]).includes(9999)).toBe(false);
    expect(trimOutliers([100, 200]).length).toBe(2); // <3 untouched
  });
});

describe("TCDB checklist names (vintage vaults)", () => {
  it("drops the VAR tag and its descriptor so real listings match", () => {
    const name = "1956 Topps #33 Roberto Clemente VAR VAR: Gray Back";
    const groups = requiredTokenGroups(name);
    expect(groups.flat()).not.toContain("var");
    expect(groups.flat()).not.toContain("gray");
    expect(matchesCard("1956 TOPPS GRAY BACK #33 ROBERTO CLEMENTE PSA 4", extractYear(name), groups)).toBe(true);
  });
  it("drops a bare trailing VAR / CPC / UER tag", () => {
    const flat = requiredTokenGroups("1971 Milk Duds - Boxes #NNO Harmon Killebrew VAR CPC UER").flat();
    expect(flat).not.toContain("var");
    expect(flat).not.toContain("cpc");
    expect(flat).not.toContain("uer");
  });
  it("accepts Roberto for a card printed as Bob Clemente", () => {
    const name = "1963 Topps #540 Bob Clemente";
    expect(matchesCard("1963 Topps #540 Roberto Clemente Pirates SGC 3", extractYear(name), requiredTokenGroups(name))).toBe(true);
  });
});

describe("titleMatchesCard (image candidates)", () => {
  it("rejects the common base card offered for an oddball issue", () => {
    expect(titleMatchesCard("1960 Topps Roberto Clemente #326 Called Bob On Card", "1960 Topps Venezuelan Tattoos #NNO Bob Clemente")).toBe(false);
    expect(titleMatchesCard("1956 Topps Pittsburgh Pirates Team Card #121", "1956 Pittsburgh Pirates Team Issue #NNO Roberto Clemente")).toBe(false);
  });
  it("accepts a listing of the actual card", () => {
    expect(titleMatchesCard("1963 Jell-O #143 Roberto Clemente Pirates", "1963 Jell-O #143 Roberto Clemente")).toBe(true);
  });
});

describe("TCDB serial / memorabilia tags (Kobe Vault)", () => {
  it("drops SN### and MEM so listings can match", () => {
    const name = "1996 Collector's Edge Rookie Rage - Key Kraze #3 Kobe Bryant SN3200";
    const flat = requiredTokenGroups(name).flat();
    expect(flat).not.toContain("sn3200");
    expect(matchesCard("1996 Collector's Edge Rookie Rage Key Kraze #3 Kobe Bryant /3200", extractYear(name), requiredTokenGroups(name))).toBe(true);
    const mem = "2006-07 Bowman Elevation - Executive Level Relics (79) Blue #ELR-KB Kobe Bryant MEM, SN79";
    const memFlat = requiredTokenGroups(mem).flat();
    expect(memFlat).not.toContain("mem");
    expect(memFlat).not.toContain("sn79");
    expect(memFlat).toContain("relics");
  });
  it("keeps the Row designation, which neither half survives alone", () => {
    const row2 = "1997-98 Flair Showcase - Legacy Collection Row 2 #1 Michael Jordan";
    const row3 = "1997-98 Flair Showcase - Legacy Collection Row 3 #1 Michael Jordan";
    expect(requiredTokenGroups(row2)).toContainEqual(["row 2", "row2"]);
    // The whole point: Row 2 and Row 3 must no longer reduce to the same thing.
    expect(requiredTokenGroups(row2)).not.toEqual(requiredTokenGroups(row3));

    const t2 = "1997-98 Flair Showcase - Michael Jordan #1 Row 2";
    expect(matchesCard(t2, extractYear(row2), requiredTokenGroups(row2))).toBe(true);
    expect(matchesCard(t2, extractYear(row3), requiredTokenGroups(row3))).toBe(false);
    // Sellers write it both ways.
    expect(matchesCard("1997 Flair Showcase Jordan #1 ROW2", extractYear(row2), requiredTokenGroups(row2))).toBe(true);
  });
  it("leaves a name without a row designation alone", () => {
    expect(requiredTokenGroups("1986 Fleer #57 Michael Jordan").flat()).not.toContain("row 1");
  });
  it("does not strip words that merely start with sn", () => {
    expect(requiredTokenGroups("1997 Fleer Sneaker Sensations #1 Kobe Bryant").flat()).toContain("sneaker");
  });
});

describe("two-digit numbers in a card name", () => {
  const atFifty = "1996-97 Topps NBA at 50 #138 Kobe Bryant RC";
  const base = "1996-97 Topps #138 Kobe Bryant RC";

  it("keeps the number that distinguishes a parallel", () => {
    // "nba" is a stopword and "at" is too short, so "50" is all that is left to
    // tell this from the base rookie — which was priced off it.
    expect(requiredTokenGroups(atFifty).flat()).toContain("50");
    expect(requiredTokenGroups(base).flat()).not.toContain("50");
    expect(matcherIdentity(atFifty, "kobe-vault", "138"))
      .not.toBe(matcherIdentity(base, "kobe-vault", "138"));
  });

  it("does not mistake a season suffix for a number", () => {
    // "1996-97" is one season. Keeping "97" would demand it of every listing,
    // and a listing written "1996 Topps Kobe" does not have it.
    expect(requiredTokenGroups(base).flat()).not.toContain("97");
    expect(requiredTokenGroups("2008-09 Upper Deck MVP #12 Kobe Bryant").flat()).not.toContain("09");
  });

  it("requires a numeric token on digit boundaries, not as a substring", () => {
    const groups = requiredTokenGroups(atFifty);
    const year = extractYear(atFifty);
    expect(matchesCard("1996-97 Topps Kobe Bryant NBA at 50 #138 RC", year, groups)).toBe(true);
    expect(matchesCard("1996-97 Topps Kobe Bryant #138 NBA 50th Anniversary", year, groups)).toBe(true);
    // A price or a longer number must not satisfy it.
    expect(matchesCard("1996-97 Topps Kobe Bryant #138 RC $250", year, groups)).toBe(false);
    expect(matchesCard("1996-97 Topps Kobe Bryant #138 RC 1950 reprint", year, groups)).toBe(false);
    expect(matchesCard("1996-97 Topps Kobe Bryant #138 RC", year, groups)).toBe(false);
  });

  it("still drops single digits, which would admit almost anything", () => {
    expect(requiredTokenGroups("1999-00 Upper Deck Ultimate Victory - 1 of 1 #114 Michael Jordan").flat())
      .not.toContain("1");
  });
});

describe("cards the matcher cannot tell apart", () => {
  const uv = (subset: string, n = "114") =>
    `1999-00 Upper Deck Ultimate Victory${subset ? ` - ${subset}` : ""} #${n} Michael Jordan`;

  it("gives subsets of one set the same identity, because their tokens collide", () => {
    // "Victory Collection" and "Ultimate Collection" reuse words already in the
    // set name, and "collection" is a stopword — nothing survives to split them.
    const a = matcherIdentity(uv("Victory Collection"), "mj-vault", "114");
    const b = matcherIdentity(uv("Ultimate Collection"), "mj-vault", "114");
    const c = matcherIdentity(uv("1 of 1"), "mj-vault", "114");
    expect(a).toBe(b);
    expect(a).toBe(c);
  });

  it("keeps genuinely different cards apart", () => {
    expect(matcherIdentity(uv("Victory Collection"), "mj-vault", "114"))
      .not.toBe(matcherIdentity(uv("Victory Collection"), "mj-vault", "115"));
    expect(matcherIdentity("1993 Ultra Power In The Key #2", "mj-hierarchy", "2"))
      .not.toBe(matcherIdentity("1993 Ultra All-Defensive #2", "mj-hierarchy", "2"));
    // The Row fix means these no longer collide.
    expect(matcherIdentity("1997-98 Flair Showcase - Legacy Collection Row 2 #1 Michael Jordan", "mj-vault", "1"))
      .not.toBe(matcherIdentity("1997-98 Flair Showcase - Legacy Collection Row 3 #1 Michael Jordan", "mj-vault", "1"));
  });

  it("flags every card in a colliding group and nothing else", () => {
    const cards = [
      { id: "a", name: uv("Victory Collection"), catalog: "mj-vault", card_number: "114" },
      { id: "b", name: uv("Ultimate Collection"), catalog: "mj-vault", card_number: "114" },
      { id: "c", name: uv("1 of 1"), catalog: "mj-vault", card_number: "114" },
      { id: "d", name: uv("Victory Collection", "115"), catalog: "mj-vault", card_number: "115" },
      { id: "e", name: "1986 Fleer #57 Michael Jordan", catalog: "mj-vault", card_number: "57" },
    ];
    const flagged = indistinguishableCardIds(cards);
    expect([...flagged].sort()).toEqual(["a", "b", "c"]);
  });

  it("ignores cards with no number, which have no sibling group here", () => {
    const cards = [
      { id: "a", name: "1991 Star Michael Jordan", catalog: "mj-vault", card_number: null },
      { id: "b", name: "1991 Star Michael Jordan", catalog: "mj-vault", card_number: null },
    ];
    expect(indistinguishableCardIds(cards).size).toBe(0);
  });
});

describe("card number must be in the listing", () => {
  const legacy = "2008-09 Upper Deck Michael Jordan Legacy Collection #1032 Michael Jordan - Game 1032";
  it("builds a tolerant pattern, and none for unnumbered cards", () => {
    expect(cardNumberPattern("1996-97 Topps - ProFiles #PF-3 Michael Jordan")!.test("1996 Topps Pro Files PF3 Michael Jordan")).toBe(true);
    expect(cardNumberPattern("1996-97 Topps - ProFiles #PF-3 Michael Jordan")!.test("1996 Topps Pro Files #PF-3 Jordan")).toBe(true);
    expect(cardNumberPattern("1991-92 Hoops #30 Michael Jordan")!.test("1991 Hoops #303 Jordan")).toBe(false);
    const p = cardNumberPattern("1991-92 Hoops #30 Michael Jordan");
    expect(numberConsistent("1991 Hoops #303 Jordan", p)).toBe(false);   // names another card
    expect(numberConsistent("1991 Hoops #30 Jordan", p)).toBe(true);
    expect(numberConsistent("1991 Hoops Michael Jordan Bulls", p)).toBe(true); // no number → can't contradict
    expect(cardNumberPattern("1956 Pittsburgh Pirates Team Issue #NNO Roberto Clemente")).toBeNull();
  });
  it("won't price a card off other cards in its set", () => {
    const others = [1, 2, 3, 4, 5].map((i) => ({ title: `2008-09 Upper Deck Michael Jordan Legacy Collection #${100 + i} Michael Jordan`, cents: 999 }));
    expect(priceFromListings(others, "2008-09 Upper Deck Michael Jordan Legacy Collection #1032 Michael Jordan", "raw", 3)).toBeNull();
    const own = [1, 2, 3].map(() => ({ title: "2008-09 Upper Deck Legacy Collection #1032 Michael Jordan", cents: 499 }));
    expect(priceFromListings([...others, ...own], "2008-09 Upper Deck Michael Jordan Legacy Collection #1032 Michael Jordan", "raw", 3)).toEqual({ medianCents: 499, count: 3 });
    expect(legacy).toContain("#1032");
  });

  // The live case this came from: eBay's 48 results for MJx Timepieces Bronze
  // #3 contained one real #3 at $999.99, one listing for #78 whose bare
  // trailing number read as "unnumbered", and one with no number at all. The
  // loose matcher published $223.23 as #3's price.
  it("strict mode keeps a serial-numbered card off its setmates' prices", () => {
    const name = "1998 Upper Deck MJx - Timepieces Bronze #3 Michael Jordan";
    const live = [
      { title: "1998 Upper Deck MJX Michael Jordan #3 MJ Timepieces Bronze /230", cents: 99999 },
      { title: "1998 UPPER DECK MJX MJ TIMEPIECES DIECUT DIE-CUT BRONZE MICHAEL JORDAN 78", cents: 11900 },
      { title: "1998-99 Michael Jordan Upper Deck MJx Die-Cut SSP /230 Timepieces Bronze", cents: 22323 },
    ];
    // Loose: all three count, and the median is a price for a card we don't have.
    expect(priceFromListings(live, name, "raw", 3)).toEqual({ medianCents: 22323, count: 3 });
    // Strict: only the genuine #3 survives, so there is no comp rather than a wrong one.
    expect(priceFromListings(live, name, "raw", 3, { cardNumber: "3", printRun: 230 })).toBeNull();
  });

  it("strict mode still prices a card with enough of its own listings", () => {
    const name = "1998 Upper Deck MJx - Timepieces Bronze #3 Michael Jordan";
    const own = [19900, 20900, 21900].map((cents) => ({
      title: "1998 Upper Deck MJx Timepieces Bronze #3 Michael Jordan /230",
      cents,
    }));
    expect(priceFromListings(own, name, "raw", 3, { cardNumber: "3", printRun: 230 })).toEqual({
      medianCents: 20900,
      count: 3,
    });
  });

  it("strict mode rejects the wrong parallel at the same number", () => {
    const name = "1998 Upper Deck Michael Jordan Living Legend - Game Action Silver #G22 Michael Jordan";
    const red = [1, 2, 3].map(() => ({
      title: "1998-99 Upper Deck Michael Jordan Living Legend Game Action Red #G22 /2300",
      cents: 5000,
    }));
    expect(priceFromListings(red, name, "raw", 3, { cardNumber: "G22", printRun: 230 })).toBeNull();
  });
});
