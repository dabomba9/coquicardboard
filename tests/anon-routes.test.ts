import { describe, expect, it } from "vitest";
import { anonPublicPath, anonRewritePath } from "@/lib/anon-routes";

describe("anon routes", () => {
  it("sends anonymous visitors to the cached copy of public pages", () => {
    expect(anonRewritePath("/", false)).toBe("/anon/v1");
    expect(anonRewritePath("/cards/abc-123", false)).toBe("/anon/v1/cards/abc-123");
    expect(anonRewritePath("/mj-hierarchy", false)).toBe("/anon/v1/mj-hierarchy");
    expect(anonRewritePath("/guides/grading-basics", false)).toBe("/anon/v1/guides/grading-basics");
    expect(anonRewritePath("/sets/mj-vault/1986-fleer", false)).toBe("/anon/v1/sets/mj-vault/1986-fleer");
    expect(anonRewritePath("/sets/", false)).toBe("/anon/v1/sets");
  });

  it("keeps signed-in users on the live page when it is personalised", () => {
    expect(anonRewritePath("/cards/abc-123", true)).toBeNull();
    expect(anonRewritePath("/mj-hierarchy", true)).toBeNull();
    // identical for everyone, so the cached copy is fine
    expect(anonRewritePath("/guides/grading-basics", true)).toBe("/anon/v1/guides/grading-basics");
    expect(anonRewritePath("/", true)).toBe("/anon/v1");
  });

  it("never touches routes that read the query, the account, or the API", () => {
    for (const p of ["/vault", "/kobe-vault", "/collection", "/want-list", "/login", "/api/me", "/sitemap.xml", "/u/someone", "/cards", "/cards/a/b"]) {
      expect(anonRewritePath(p, false)).toBeNull();
    }
  });

  it("maps internal paths back to public ones", () => {
    expect(anonPublicPath("/anon/v1")).toBe("/");
    expect(anonPublicPath("/anon/v1/cards/x")).toBe("/cards/x");
    expect(anonPublicPath("/cards/x")).toBeNull();
  });
});
