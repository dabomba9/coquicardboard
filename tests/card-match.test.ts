import { describe, expect, it } from "vitest";
import { collapseTwins, matchCandidates, tokens, type Candidate } from "@/lib/card-match";

const c = (slug: string, set_name: string, name: string): Candidate => ({ id: slug, slug, name, set_name, catalog: "x", year: 1996, card_number: "138" });

describe("tokens", () => {
  it("drops years, bare numbers, accents, apostrophes and filler", () => {
    expect(tokens("1995-96 Collector's Choice #45 Michael Jordan RC")).toEqual(["collectors", "choice", "michael", "jordan"]);
    expect(tokens("Pokémon Card")).toEqual(["pokemon"]);
  });
});

describe("matchCandidates", () => {
  it("matches a lone candidate when the words agree, or when the row has no words", () => {
    const one = [c("a", "1986 Fleer", "1986 Fleer #57 Michael Jordan RC")];
    expect(matchCandidates({ name: "Michael Jordan", set: "Fleer", variant: "" }, one).status).toBe("matched");
    expect(matchCandidates({ name: "", set: "", variant: "" }, one).status).toBe("matched");
  });
  it("rejects a lone candidate when the row is clearly something else", () => {
    const one = [c("a", "1986 Fleer", "1986 Fleer #57 Michael Jordan RC")];
    expect(matchCandidates({ name: "Larry Bird", set: "Topps", variant: "" }, one).status).toBe("none");
  });
  it("returns none with no candidates", () => {
    expect(matchCandidates({ name: "x", set: "", variant: "" }, []).status).toBe("none");
  });
  it("chooses by set and variant among several", () => {
    const cands = [
      c("chrome", "1996 Topps Chrome", "1996 Topps Chrome #138 Kobe Bryant RC"),
      c("chrome-ref", "1996 Topps Chrome", "1996 Topps Chrome #138 Kobe Bryant Refractor RC"),
      c("flair", "1996 Flair Showcase", "1996 Flair Showcase #138 Kobe Bryant"),
    ];
    const r = matchCandidates({ name: "Kobe Bryant", set: "Topps Chrome", variant: "Refractor" }, cands);
    expect(r).toMatchObject({ status: "matched", card: { slug: "chrome-ref" } });
  });
  it("prefers the plain card when the row names no variant", () => {
    const cands = [
      c("chrome", "1996 Topps Chrome", "1996 Topps Chrome #138 Kobe Bryant RC"),
      c("chrome-ref", "1996 Topps Chrome", "1996 Topps Chrome #138 Kobe Bryant Refractor RC"),
    ];
    expect(matchCandidates({ name: "Kobe Bryant", set: "Topps Chrome", variant: "" }, cands)).toMatchObject({ status: "matched", card: { slug: "chrome" } });
  });
  it("reports ambiguity instead of guessing", () => {
    const cands = [c("a", "1996 Fleer", "1996 Fleer #138 Kobe Bryant"), c("b", "1996 Fleer Ultra", "1996 Fleer Ultra #138 Kobe Bryant")];
    const r = matchCandidates({ name: "Kobe Bryant", set: "", variant: "" }, cands);
    expect(r.status).toBe("ambiguous");
    if (r.status === "ambiguous") expect(r.options.length).toBeGreaterThanOrEqual(2);
  });
  it("is ambiguous, not matched, when the row has no words and several cards share the number", () => {
    const cands = [c("a", "S1", "S1 #138 A"), c("b", "S2", "S2 #138 B")];
    expect(matchCandidates({ name: "", set: "", variant: "" }, cands).status).toBe("ambiguous");
  });
});

describe("twin listings across catalogs", () => {
  const twin = (slug: string, catalog: string, name: string): Candidate => ({ id: slug, slug, name, set_name: "1986 Fleer", catalog, year: 1986, card_number: "57" });
  const hier = twin("1986-fleer-57-rc-57-10", "mj-hierarchy", "1986 Fleer #57 RC");
  const vault = twin("v59-1986-87-fleer-57-michael-jordan", "mj-vault", "1986-87 Fleer #57 Michael Jordan RC");

  it("keeps the hierarchy listing and lends it the vault listing's words", () => {
    const c = collapseTwins([vault, hier]);
    expect(c.length).toBe(1);
    expect(c[0].slug).toBe(hier.slug);
    expect(c[0].alt).toContain("Michael Jordan");
  });
  it("matches a row that names the player to the hierarchy card", () => {
    expect(matchCandidates({ name: "Michael Jordan", set: "Fleer", variant: "" }, [vault, hier])).toMatchObject({ status: "matched", card: { slug: hier.slug } });
  });
  it("treats season-style set names as the same set (1986 Fleer vs 1986-87 Fleer)", () => {
    const v2 = { ...vault, set_name: "1986-87 Fleer" };
    expect(collapseTwins([v2, hier]).length).toBe(1);
    expect(collapseTwins([{ ...v2, set_name: "1986-87 Topps", name: "1986-87 Topps #57 Michael Jordan" }, hier]).length).toBe(2);
  });
  it("works when the vault listing has no set at all (the set is only in its name)", () => {
    expect(collapseTwins([{ ...vault, set_name: null }, hier]).length).toBe(1);
  });
  it("leaves cards alone when there's no single hierarchy twin", () => {
    expect(collapseTwins([vault, { ...vault, slug: "other", catalog: "kobe-vault" }]).length).toBe(2);
    expect(collapseTwins([hier]).length).toBe(1);
  });
});
