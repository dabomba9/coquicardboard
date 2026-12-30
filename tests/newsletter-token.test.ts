import { describe, expect, it } from "vitest";
import { newsletterUnsubscribeUrl, signNewsletterUnsubscribe, signUnsubscribe, verifyNewsletterUnsubscribe } from "@/lib/alert-token";

const id = "123e4567-e89b-12d3-a456-426614174000";

describe("newsletter unsubscribe links", () => {
  it("accepts only its own token for that signup", () => {
    const t = signNewsletterUnsubscribe(id, "s3cret");
    expect(verifyNewsletterUnsubscribe(id, t, "s3cret")).toBe(true);
    expect(verifyNewsletterUnsubscribe(id, t, "other")).toBe(false);
    expect(verifyNewsletterUnsubscribe(id, signUnsubscribe(id, "s3cret"), "s3cret")).toBe(false);
    expect(newsletterUnsubscribeUrl("https://x.test", id, "s3cret")).toBe(`https://x.test/api/newsletter/unsubscribe?u=${id}&t=${t}`);
  });
});
