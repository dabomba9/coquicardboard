// Pure: did yesterday's visitor count jump or fall sharply against the two weeks before it?
// Thresholds are deliberately blunt: a small site swings a lot from day to day.

export type TrafficAlert = { kind: "spike" | "drop"; visitors: number; usual: number };

export function detectTraffic(history: number[], yesterday: number): TrafficAlert | null {
  if (history.length < 7) return null;
  const usual = history.reduce((a, b) => a + b, 0) / history.length;
  const rounded = Math.round(usual);
  if (yesterday >= usual * 2 && yesterday - usual >= 15) return { kind: "spike", visitors: yesterday, usual: rounded };
  if (usual >= 10 && yesterday <= usual * 0.4) return { kind: "drop", visitors: yesterday, usual: rounded };
  return null;
}
