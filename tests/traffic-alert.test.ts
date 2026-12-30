import { describe, expect, it } from "vitest";
import { detectTraffic } from "@/lib/traffic-alert";

const flat = Array(14).fill(20);

describe("detectTraffic", () => {
  it("flags big jumps and falls only", () => {
    expect(detectTraffic(flat, 45)).toEqual({ kind: "spike", visitors: 45, usual: 20 });
    expect(detectTraffic(flat, 5)).toEqual({ kind: "drop", visitors: 5, usual: 20 });
    expect(detectTraffic(flat, 25)).toBeNull();
  });
  it("stays quiet on tiny numbers or too little history", () => {
    expect(detectTraffic(Array(14).fill(3), 9)).toBeNull();
    expect(detectTraffic(Array(14).fill(3), 0)).toBeNull();
    expect(detectTraffic([20, 20], 90)).toBeNull();
  });
});
