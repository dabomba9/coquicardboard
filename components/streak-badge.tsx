"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { localDateKey, milestoneAt, parseStreak, recordVisit, STREAK_MILESTONES } from "@/lib/daily";
import { playFanfare } from "@/lib/sfx";

const KEY = "cc-streak";
const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => { listeners.add(cb); return () => { listeners.delete(cb); }; };
const readRaw = () => { try { return window.localStorage.getItem(KEY); } catch { return null; } };

/** Counts the days in a row the visitor has opened the site (stored in this browser only). */
export function StreakBadge() {
  // null on the server and during hydration, so the markup matches before the real value shows.
  const raw = useSyncExternalStore(subscribe, readRaw, () => null);
  const streak = useMemo(() => parseStreak(raw), [raw]);

  useEffect(() => {
    const prev = parseStreak(readRaw());
    const next = recordVisit(prev, localDateKey(new Date()));
    if (next === prev) return; // already counted today
    try { window.localStorage.setItem(KEY, JSON.stringify(next)); } catch { return; }
    listeners.forEach((cb) => cb());
    // Announce a milestone only on the visit that reaches it.
    // Delayed a beat: this effect runs before the page-level <Toaster> has subscribed, and a
    // toast sent that early is dropped.
    const m = milestoneAt(next.count);
    if (!m) return;
    // No cleanup on purpose: React's dev double-run would cancel it, and the visit is already
    // recorded, so a cancelled toast would never be re-sent. The toast is global anyway.
    window.setTimeout(() => {
      toast.success(`${m.icon} Streak badge: ${m.name}`, { description: `${next.count} days in a row. Nice.` });
      playFanfare();
    }, 700);
  }, []);

  if (!streak) return <div className="h-6" aria-hidden="true" />;
  const badges = STREAK_MILESTONES.filter((m) => streak.best >= m.days).length;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-data text-sm">
      <span className="text-accent" aria-label={`${streak.count} day visit streak`}>
        ▮ STREAK {streak.count} {streak.count === 1 ? "DAY" : "DAYS"}
      </span>
      {streak.best > streak.count && <span className="text-muted">BEST {streak.best}</span>}
      {badges > 0 && <span className="text-muted">{badges} {badges === 1 ? "BADGE" : "BADGES"}</span>}
    </div>
  );
}
