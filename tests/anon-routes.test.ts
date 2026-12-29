import { describe, expect, it } from "vitest";
import { vaultSegmentParams } from "@/lib/vault-filter";
import { anonPublicPath, anonRewritePath } from "@/lib/anon-routes";

describe("anon routes", () => {
  it("sends anonymous visitors to the cached copy of public pages", () => {
    expect(anonRewritePath("/", false)).toBe("/anon/v1");
    expect(anonRewritePath("/cards/abc-123", false)).toBe("/anon/v1/cards/abc-123");
    expect(anonRewritePath("/mj-hierarchy", false)).toBe("/anon/v1/mj-hierarchy");
    expect(anonRewritePath("/guides/grading-basics", false)).toBe("/anon/v1/guides/grading-basics");
    expect(anonRewritePath("/sets/mj-vault/1986-fleer", false)).toBe("/anon/v1/sets/mj-vault/1986-fleer");
    expect(anonRewritePath("/sets/", false)).toBe("/anon/v1/sets");
    expect(anonRewritePath("/es", false)).toBe("/anon/v1/es");
    expect(anonRewritePath("/glossary", false)).toBe("/anon/v1/glossary");
    expect(anonRewritePath("/glossary/refractor", true)).toBe("/anon/v1/glossary/refractor");
    expect(anonRewritePath("/es/guides/raw-vs-graded", false)).toBe("/anon/v1/es/guides/raw-vs-graded");
  });

  it("keeps signed-in users on the live page when it is personalised", () => {
    expect(anonRewritePath("/cards/abc-123", true)).toBeNull();
    expect(anonRewritePath("/mj-hierarchy", true)).toBeNull();
    // set checklists show your progress when signed in
    expect(anonRewritePath("/sets/mj-vault/1986-fleer", true)).toBeNull();
    expect(anonRewritePath("/sets", true)).toBe("/anon/v1/sets");
    // identical for everyone, so the cached copy is fine
    expect(anonRewritePath("/guides/grading-basics", true)).toBe("/anon/v1/guides/grading-basics");
    expect(anonRewritePath("/", true)).toBe("/anon/v1");
    expect(anonRewritePath("/es/guides", true)).toBe("/anon/v1/es/guides");
  });

  it("caches vault lists per filter combination, for anonymous visitors only", () => {
    expect(anonRewritePath("/vault", false, "")).toBe("/anon/v1/vault/all");
    expect(anonRewritePath("/kobe-vault", false, "?page=2&utm_source=x")).toBe("/anon/v1/kobe-vault/page%3D2");
    // equivalent URLs share one cached page
    expect(anonRewritePath("/vault", false, "?sort=name&year=1986")).toBe(anonRewritePath("/vault", false, "?year=1986&sort=name&fbclid=1"));
    expect(anonRewritePath("/vault", false, "?sort=bogus&page=0")).toBe("/anon/v1/vault/all");
    expect(anonRewritePath("/vault", true, "")).toBeNull();
    // free-text search is unbounded, so it stays live
    expect(anonRewritePath("/vault", false, "?q=jordan")).toBeNull();
  });

  it("round-trips a vault segment", () => {
    const seg = decodeURIComponent(anonRewritePath("/vault", false, "?manufacturer=Fleer&page=3")!.split("/").pop()!);
    expect(vaultSegmentParams(seg)).toEqual({ manufacturer: "Fleer", page: "3" });
    expect(vaultSegmentParams("all")).toEqual({});
  });

  it("never touches routes that read the account or the API", () => {
    for (const p of ["/collection", "/want-list", "/login", "/api/me", "/sitemap.xml", "/u/someone", "/cards", "/cards/a/b"]) {
      expect(anonRewritePath(p, false)).toBeNull();
    }
  });

  it("maps internal paths back to public ones", () => {
    expect(anonPublicPath("/anon/v1")).toBe("/");
    expect(anonPublicPath("/anon/v1/cards/x")).toBe("/cards/x");
    expect(anonPublicPath("/cards/x")).toBeNull();
  });
});
