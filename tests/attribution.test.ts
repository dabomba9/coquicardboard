import { describe, expect, it } from "vitest";
import { firstTouch, parseFirstTouch, sourceLabel } from "@/lib/attribution";

const page = "https://coquicardboard.com/mj-hierarchy";

describe("firstTouch", () => {
  it("classifies referrers", () => {
    expect(firstTouch(page, "https://www.google.com/")).toEqual({ source: "google.com", medium: "search", landing: "/mj-hierarchy" });
    expect(firstTouch(page, "https://chatgpt.com/x").medium).toBe("ai");
    expect(firstTouch(page, "https://www.reddit.com/r/x").medium).toBe("social");
    expect(firstTouch(page, "https://kentbwalker.chatgpt.site/").medium).toBe("referral");
  });
  it("treats no referrer or our own pages as direct, and prefers tags", () => {
    expect(firstTouch(page, "").source).toBe("direct");
    expect(firstTouch(page, "https://coquicardboard.com/vault").source).toBe("direct");
    expect(sourceLabel(firstTouch(`${page}?utm_source=instagram&utm_medium=post`, "https://l.instagram.com/"))).toBe("instagram / post");
  });
});

describe("parseFirstTouch", () => {
  it("reads a cookie value and strips anything odd", () => {
    const cookie = encodeURIComponent(JSON.stringify({ source: "<b>x</b>", medium: "search", landing: "/a" }));
    expect(parseFirstTouch(cookie)).toMatchObject({ source: "bx/b", medium: "search", landing: "/a" });
    expect(parseFirstTouch("not json")).toBeNull();
    expect(parseFirstTouch(undefined)).toBeNull();
  });
});
