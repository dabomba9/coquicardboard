"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import { allTrophies, levelFor, newlyEarned, streakTrophies, type Trophy } from "@/lib/progress";
import { useStreak } from "@/components/streak-store";
import { playFanfare, playLevelUp } from "@/lib/sfx";
import { cn } from "@/lib/utils";

const SEGMENTS = 20;

/** Level + XP bar and a trophy case, all derived from how many (and which) cards are owned. */
export function ProgressPanel({ owned, variety, storageKey }: { owned: number; variety: Trophy[]; storageKey: string }) {
  const [open, setOpen] = useState(false);
  const lv = levelFor(owned);
  // Streak trophies come from this browser's visit streak; the home page announces them itself.
  const streak = useStreak();
  const earnedTrophies = useMemo(() => allTrophies(owned, variety), [owned, variety]);
  const trophies = useMemo(() => [...earnedTrophies, ...streakTrophies(streak?.best ?? 0)], [earnedTrophies, streak]);
  const firstRun = useRef(true);
  const earned = trophies.filter((t) => t.done).length;
  const filled = Math.round(lv.pct * SEGMENTS);

  // Announce anything newly earned since the last visit. The very first visit records the
  // current state silently so an existing collection doesn't fire a wall of toasts.
  useEffect(() => {
    const key = `cc-trophies:${storageKey}`;
    let seen: string[] | null = null;
    try {
      const raw = window.localStorage.getItem(key);
      seen = raw ? (JSON.parse(raw) as string[]) : null;
    } catch { seen = null; }
    const levelIds = Array.from({ length: lv.level }, (_, i) => `level-${i + 1}`);
    const doneIds = earnedTrophies.filter((t) => t.done).map((t) => t.id);
    if (seen !== null) {
      const fresh = newlyEarned(earnedTrophies, seen);
      const newLevel = !seen.includes(`level-${lv.level}`);
      // On the first run (page load) this effect fires before the page-level <Toaster> has
      // subscribed, and a toast sent that early is dropped, so wait a beat. Later runs (a card was
      // just added) go straight out. No cleanup: the seen-list below is already written, so a
      // cancelled toast would never be re-sent (React's dev double-run would cancel it).
      const announce = () => {
        if (newLevel) toast.success(`LEVEL UP! Lv ${lv.level} · ${lv.title}`);
        fresh.slice(0, 3).forEach((t) => toast.success(`${t.icon} Trophy unlocked: ${t.name}`, { description: t.desc }));
        if (newLevel) playLevelUp();
        else if (fresh.length) playFanfare();
      };
      if (newLevel || fresh.length) {
        if (firstRun.current) window.setTimeout(announce, 700);
        else announce();
      }
    }
    firstRun.current = false;
    try { window.localStorage.setItem(key, JSON.stringify([...levelIds, ...doneIds])); } catch {}
  }, [earnedTrophies, lv.level, lv.title, storageKey]);

  return (
    <section aria-label="Your progress" className="mb-4 rounded-xl border border-border/60 bg-foreground/[0.03] p-3">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <div className="min-w-0">
          <div className="font-display text-lg uppercase leading-none text-accent">Lv {lv.level} · {lv.title}</div>
          <div className="mt-1 font-data text-xs text-muted">
            {lv.next === null ? `${owned.toLocaleString()} XP · max level` : `${lv.into.toLocaleString()} / ${lv.span.toLocaleString()} XP to ${levelFor(lv.next).title}`}
          </div>
        </div>
        <div className="xp-bar min-w-[8rem] flex-1" role="progressbar" aria-label="XP to next level" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(lv.pct * 100)}>
          <div className="xp-bar__fill" style={{ width: `${(filled / SEGMENTS) * 100}%` }} />
        </div>
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          aria-controls="trophy-case"
          className="pixel-btn pixel-btn--secondary inline-flex h-8 items-center gap-1.5 border border-border/60 px-3 text-xs font-medium"
        >
          🏆 Trophies <span className="font-data text-accent">{earned}/{trophies.length}</span>
        </button>
      </div>

      {open && (
        <ul id="trophy-case" className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {trophies.map((t) => (
            <li
              key={t.id}
              className={cn(
                "flex items-center gap-3 rounded-lg border px-3 py-2",
                t.done ? "border-accent/60 bg-accent/10" : "border-border/50 opacity-70"
              )}
            >
              <span aria-hidden="true" className={cn("text-2xl", !t.done && "grayscale")}>{t.done ? t.icon : "🔒"}</span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold">{t.name}</div>
                <div className="text-[11px] leading-snug text-muted">{t.desc}</div>
                {!t.done && t.need > 1 && (
                  <div className="mt-1 font-data text-[11px] text-muted">{t.have.toLocaleString()} / {t.need.toLocaleString()}</div>
                )}
              </div>
              <span className="sr-only">{t.done ? "Unlocked" : "Locked"}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
