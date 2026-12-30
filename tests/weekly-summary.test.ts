import { describe, expect, it } from "vitest";
import { buildWeeklyEmail, type WeeklyStats } from "@/lib/weekly-summary";

const stats: WeeklyStats = {
  visitors: 120, prevVisitors: 100, views: 300, prevViews: 400, ebayClicks: 3, prevEbayClicks: 0,
  newAccounts: 1, newsletter: 0,
  topPages: [{ path: "/mj-hierarchy", views: 50 }],
  sources: [{ source: "google / organic", sessions: 40 }],
  noResultSearches: [],
};

describe("buildWeeklyEmail", () => {
  it("shows the week's numbers and changes", () => {
    const m = buildWeeklyEmail(stats, "https://example.com");
    expect(m.subject).toBe("Coqui Cardboard week: 120 visitors, 300 page views");
    expect(m.text).toContain("Visitors: 120 (up 20%)");
    expect(m.text).toContain("Page views: 300 (down 25%)");
    expect(m.text).toContain("eBay clicks: 3\n"); // nothing to compare with
    expect(m.text).toContain("https://example.com/admin/analytics?days=7");
  });

  it("leaves out empty lists and escapes search terms", () => {
    expect(buildWeeklyEmail(stats, "https://example.com").text).not.toContain("Searches with no results");
    const m = buildWeeklyEmail({ ...stats, noResultSearches: [{ term: "<script>", count: 2 }] }, "https://example.com");
    expect(m.html).toContain("&lt;script&gt;");
    expect(m.html).not.toContain("<script>");
  });
});
