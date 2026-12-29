import { describe, expect, it } from "vitest";
import { burstParticles } from "@/lib/pixel-burst";

describe("burstParticles", () => {
  it("makes the requested number of particles within a bounded radius", () => {
    const ps = burstParticles(14, () => 0.5);
    expect(ps).toHaveLength(14);
    for (const p of ps) expect(Math.hypot(p.dx, p.dy)).toBeLessThanOrEqual(62 + 1);
  });
  it("spreads particles around the circle", () => {
    const ps = burstParticles(8, () => 0.5);
    expect(ps.some((p) => p.dx > 0)).toBe(true);
    expect(ps.some((p) => p.dx < 0)).toBe(true);
    expect(ps.some((p) => p.dy > 0)).toBe(true);
    expect(ps.some((p) => p.dy < 0)).toBe(true);
  });
  it("only uses known sizes and colours", () => {
    for (const p of burstParticles(30)) {
      expect([5, 8]).toContain(p.size);
      expect(p.color).toMatch(/^#[0-9a-f]{6}$/i);
    }
  });
});
