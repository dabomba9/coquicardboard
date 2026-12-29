import { describe, expect, it } from "vitest";
import { dedupeByImage } from "@/lib/dedupe-images";

const c = (id: string, image_url: string | null) => ({ id, image_url });

describe("dedupeByImage", () => {
  it("keeps the first card per picture, in order", () => {
    const out = dedupeByImage([c("a", "x"), c("b", "y"), c("c", "x"), c("d", "y"), c("e", "z")]);
    expect(out.map((o) => o.id)).toEqual(["a", "b", "e"]);
  });
  it("keeps every card without an image", () => {
    const out = dedupeByImage([c("a", null), c("b", null), c("c", "x"), c("d", "x")]);
    expect(out.map((o) => o.id)).toEqual(["a", "b", "c"]);
  });
  it("drops pictures that are already shown elsewhere (e.g. the main card or an earlier strip)", () => {
    const out = dedupeByImage([c("a", "x"), c("b", "y")], ["x", null, undefined]);
    expect(out.map((o) => o.id)).toEqual(["b"]);
  });
  it("handles an empty list", () => {
    expect(dedupeByImage([])).toEqual([]);
  });
});
