import { describe, expect, it } from "vitest";
import { MAX_MESSAGE, buildFeedbackEmail, cleanMessage, cleanPage } from "@/lib/feedback";

describe("feedback", () => {
  it("trims and limits the message", () => {
    expect(cleanMessage("  hi  ")).toEqual({ ok: true, message: "hi" });
    expect(cleanMessage("   ").ok).toBe(false);
    expect(cleanMessage(null).ok).toBe(false);
    expect(cleanMessage("x".repeat(MAX_MESSAGE + 1)).ok).toBe(false);
  });

  it("keeps only paths on this site", () => {
    expect(cleanPage("/brady-hierarchy?x=1")).toBe("/brady-hierarchy");
    expect(cleanPage("//evil.com")).toBeNull();
    expect(cleanPage("https://evil.com")).toBeNull();
    expect(cleanPage(undefined)).toBeNull();
  });

  it("escapes what people type in the email", () => {
    const email = buildFeedbackEmail({ message: "<img src=x>", page: "/cards/a", from: "a@b.co" }, "https://coquicardboard.com");
    expect(email.html).not.toContain("<img src=x>");
    expect(email.text).toContain("https://coquicardboard.com/cards/a");
  });
});
