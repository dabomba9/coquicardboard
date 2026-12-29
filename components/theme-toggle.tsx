"use client";

import { useEffect, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Check, Palette } from "lucide-react";
import { PALETTE_KEY, THEME_CHOICES, activeChoice, parsePalette, type PaletteId, type ThemeChoice } from "@/lib/palettes";
import { playSelect } from "@/lib/sfx";
import { cn } from "@/lib/utils";

function setPalette(p: PaletteId | null) {
  const el = document.documentElement;
  if (p) el.dataset.palette = p; else delete el.dataset.palette;
  try { if (p) localStorage.setItem(PALETTE_KEY, p); else localStorage.removeItem(PALETTE_KEY); } catch {}
}

/** Theme menu: Light, Dark, and two retro palettes (Amber terminal, Game Boy). */
export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [palette, setPaletteState] = useState<PaletteId | null>(null);
  const wrapRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Standard next-themes guard: only reveal theme-dependent UI after mount (no hydration mismatch).
  useEffect(() => {
    /* eslint-disable react-hooks/set-state-in-effect */
    setMounted(true);
    setPaletteState(parsePalette(document.documentElement.dataset.palette));
    /* eslint-enable react-hooks/set-state-in-effect */
  }, []);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!wrapRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); btnRef.current?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  const current = mounted ? activeChoice(resolvedTheme, palette) : "dark";
  const currentLabel = THEME_CHOICES.find((c) => c.id === current)?.label ?? "Dark";

  function choose(c: ThemeChoice) {
    playSelect();
    setTheme(c.base);
    setPalette(c.palette);
    setPaletteState(c.palette);
    setOpen(false);
    btnRef.current?.focus();
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        ref={btnRef}
        type="button"
        aria-label={mounted ? `Theme: ${currentLabel}. Change theme` : "Change theme"}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-9 w-9 items-center justify-center rounded-full text-muted transition-colors hover:bg-foreground/5 hover:text-foreground focus-visible:outline-none"
      >
        <Palette size={16} />
      </button>
      {open && (
        <div role="menu" aria-label="Theme" className="pixel-panel absolute right-0 top-full z-50 mt-2 w-56 rounded-lg bg-background p-1.5">
          {THEME_CHOICES.map((c) => (
            <button
              key={c.id}
              type="button"
              role="menuitemradio"
              aria-checked={current === c.id}
              onClick={() => choose(c)}
              className={cn(
                "flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-foreground/5",
                current === c.id && "bg-accent/15 text-accent"
              )}
            >
              <span aria-hidden="true" className="flex h-5 w-8 shrink-0 overflow-hidden border-2 border-border">
                <span className="flex-1" style={{ background: c.swatch[0] }} />
                <span className="w-2" style={{ background: c.swatch[1] }} />
                <span className="w-2" style={{ background: c.swatch[2] }} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block leading-tight">{c.label}</span>
                <span className="block text-[11px] leading-tight text-muted">{c.hint}</span>
              </span>
              {current === c.id && <Check size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
