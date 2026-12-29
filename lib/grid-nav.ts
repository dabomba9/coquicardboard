// Arrow-key movement over a wrapped grid of tiles (row-major), used by the vault.

export type GridKey = "ArrowLeft" | "ArrowRight" | "ArrowUp" | "ArrowDown" | "Home" | "End";

export function isGridKey(key: string): key is GridKey {
  return key === "ArrowLeft" || key === "ArrowRight" || key === "ArrowUp" || key === "ArrowDown" || key === "Home" || key === "End";
}

/**
 * Index to focus after `key` from `index` in a grid with `columns` columns and
 * `count` tiles. Left/right stop at the ends (no wrap across rows); up/down stay in
 * the column and, from a short last row, clamp to its last tile; moving down from
 * the last row goes nowhere. Returns the same index when there is no move.
 */
export function nextGridIndex(key: GridKey, index: number, count: number, columns: number): number {
  if (count <= 0) return index;
  const cols = Math.max(1, columns);
  const last = count - 1;
  switch (key) {
    case "ArrowLeft": return Math.max(0, index - 1);
    case "ArrowRight": return Math.min(last, index + 1);
    case "ArrowUp": return index - cols >= 0 ? index - cols : index;
    case "ArrowDown": {
      if (index + cols <= last) return index + cols;
      // Short last row: only drop to it if we're not already on the last row.
      const lastRowStart = Math.floor(last / cols) * cols;
      return index < lastRowStart ? last : index;
    }
    case "Home": return 0;
    case "End": return last;
  }
}

/** Columns in a wrapped grid = how many leading tiles share the first tile's top. */
export function countColumns(tops: number[]): number {
  if (tops.length === 0) return 1;
  let n = 0;
  while (n < tops.length && Math.abs(tops[n] - tops[0]) < 2) n++;
  return Math.max(1, n);
}
