// Remembers how far down a list the user was when they opened an item, so Back
// puts them there instead of at the top. Pure helpers over a Storage-like object so
// they can be tested; the component decides *when* to call them.

export type ScrollStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;

const PREFIX = "cc-scroll:";
export const SCROLL_MAX_AGE_MS = 30 * 60 * 1000;

export function saveScroll(store: ScrollStore, key: string, y: number, now = Date.now()): void {
  try { store.setItem(PREFIX + key, JSON.stringify({ y: Math.round(y), at: now })); } catch {}
}

/** Returns the saved offset once (and forgets it); null if missing, stale or invalid. */
export function takeScroll(store: ScrollStore, key: string, now = Date.now()): number | null {
  try {
    const raw = store.getItem(PREFIX + key);
    if (!raw) return null;
    store.removeItem(PREFIX + key);
    const v = JSON.parse(raw) as { y?: unknown; at?: unknown };
    if (typeof v.y !== "number" || typeof v.at !== "number") return null;
    if (now - v.at > SCROLL_MAX_AGE_MS || v.y <= 0) return null;
    return v.y;
  } catch {
    return null;
  }
}
