import { describe, expect, it } from "vitest";
import { buildAlertEmail, dueAlerts, type WantRow } from "@/lib/want-alerts";
import { isUserId, signUnsubscribe, verifyUnsubscribe } from "@/lib/alert-token";

const NOW = new Date("2026-12-30T12:00:00Z");
const w = (id: string, max: number): WantRow => ({ card_id: id, name: `Card ${id}`, slug: `card-${id}`, max_price_cents: max });
const days = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString();

describe("dueAlerts", () => {
  it("alerts when the price is at or under the target, cheapest first", () => {
    const prices = new Map([["a", 5000], ["b", 2000], ["c", 9000]]);
    const out = dueAlerts([w("a", 5000), w("b", 3000), w("c", 8000)], prices, [], NOW);
    expect(out.map((o) => o.card_id)).toEqual(["b", "a"]);
    expect(out[0]).toMatchObject({ target: 3000, current: 2000 });
  });
  it("skips cards with no price, or a price of zero", () => {
    expect(dueAlerts([w("a", 5000), w("b", 5000)], new Map([["b", 0]]), [], NOW)).toEqual([]);
  });
  it("doesn't repeat an alert at the same or a higher price within 30 days", () => {
    const prices = new Map([["a", 4000]]);
    expect(dueAlerts([w("a", 5000)], prices, [{ card_id: "a", price_cents: 4000, sent_at: days(3) }], NOW)).toEqual([]);
    expect(dueAlerts([w("a", 5000)], prices, [{ card_id: "a", price_cents: 3500, sent_at: days(3) }], NOW)).toEqual([]);
  });
  it("alerts again on a lower price, or after 30 days", () => {
    const prices = new Map([["a", 3000]]);
    expect(dueAlerts([w("a", 5000)], prices, [{ card_id: "a", price_cents: 4000, sent_at: days(3) }], NOW)).toHaveLength(1);
    expect(dueAlerts([w("a", 5000)], new Map([["a", 4000]]), [{ card_id: "a", price_cents: 4000, sent_at: days(31) }], NOW)).toHaveLength(1);
  });
});

describe("buildAlertEmail", () => {
  const item = { card_id: "a", name: "1986 Fleer #57 <RC>", slug: "1986-fleer-57", target: 25000, current: 23500 };
  it("words one card and many cards", () => {
    expect(buildAlertEmail([item], "https://x.test", "https://x.test/u").subject).toBe("1986 Fleer #57 <RC> is at your price ($235)");
    expect(buildAlertEmail([item, { ...item, card_id: "b" }], "https://x.test", "https://x.test/u").subject).toBe("2 cards on your want list hit your price");
  });
  it("links to the card, shows the prices, and includes unsubscribe in both bodies", () => {
    const e = buildAlertEmail([item], "https://x.test", "https://x.test/unsub?u=1");
    expect(e.text).toContain("https://x.test/cards/1986-fleer-57");
    expect(e.text).toContain("$235 (your max $250)");
    expect(e.text).toContain("https://x.test/unsub?u=1");
    expect(e.html).toContain("Stop these emails");
  });
  it("escapes card names in the HTML", () => {
    expect(buildAlertEmail([item], "https://x.test", "u").html).toContain("1986 Fleer #57 &lt;RC&gt;");
    expect(buildAlertEmail([item], "https://x.test", "u").html).not.toContain("<RC>");
  });
  it("formats cents", () => {
    expect(buildAlertEmail([{ ...item, current: 1250 }], "https://x.test", "u").subject).toContain("$12.50");
  });
});

describe("unsubscribe tokens", () => {
  const id = "123e4567-e89b-12d3-a456-426614174000";
  it("verifies only the matching user and secret", () => {
    const t = signUnsubscribe(id, "s3cret");
    expect(verifyUnsubscribe(id, t, "s3cret")).toBe(true);
    expect(verifyUnsubscribe(id, t, "other")).toBe(false);
    expect(verifyUnsubscribe("123e4567-e89b-12d3-a456-426614174001", t, "s3cret")).toBe(false);
    expect(verifyUnsubscribe(id, "bogus", "s3cret")).toBe(false);
    expect(verifyUnsubscribe(id, null, "s3cret")).toBe(false);
    expect(verifyUnsubscribe(id, t, "")).toBe(false);
  });
  it("recognizes user ids", () => {
    expect(isUserId(id)).toBe(true);
    expect(isUserId("nope")).toBe(false);
    expect(isUserId(null)).toBe(false);
  });
});
