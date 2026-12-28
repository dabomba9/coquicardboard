import { describe, expect, it } from "vitest";
import { thumbPathFor, thumbUrlFor } from "@/lib/thumbs";

describe("thumbs", () => {
  it("maps an R2 original to its webp thumb", () => {
    expect(thumbUrlFor("https://images.coquicardboard.com/cards/abc-123.jpg")).toBe(
      "https://images.coquicardboard.com/thumbs/abc-123.webp"
    );
    expect(thumbUrlFor("https://images.coquicardboard.com/cards/abc-back.png")).toBe(
      "https://images.coquicardboard.com/thumbs/abc-back.webp"
    );
  });

  it("leaves non-R2 and empty urls alone", () => {
    expect(thumbUrlFor("https://i.ebayimg.com/images/g/xyz/s-l1600.jpg")).toBeNull();
    expect(thumbUrlFor("http://127.0.0.1:54321/storage/v1/object/public/card-images/cards/a.jpg")).toBeNull();
    expect(thumbUrlFor(null)).toBeNull();
  });

  it("maps object keys", () => {
    expect(thumbPathFor("cards/abc.jpeg")).toBe("thumbs/abc.webp");
    expect(thumbPathFor("thumbs/abc.webp")).toBeNull();
  });
});
