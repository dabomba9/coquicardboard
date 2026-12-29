"use client";

import { useMemo, useSyncExternalStore } from "react";
import { parseStreak, type Streak } from "@/lib/daily";

// The visit streak lives in localStorage ("cc-streak"). This is the one place that reads it, so
// the home page badge and the trophy case stay in step within a tab.
export const STREAK_KEY = "cc-streak";

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };

export const readStreakRaw = () => { try { return window.localStorage.getItem(STREAK_KEY); } catch { return null; } };

export function writeStreak(s: Streak): boolean {
  try { window.localStorage.setItem(STREAK_KEY, JSON.stringify(s)); } catch { return false; }
  listeners.forEach((cb) => cb());
  return true;
}

/** The current streak, or null on the server, during hydration, and when there isn't one. */
export function useStreak(): Streak | null {
  const raw = useSyncExternalStore(subscribe, readStreakRaw, () => null);
  return useMemo(() => parseStreak(raw), [raw]);
}
