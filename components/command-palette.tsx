"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { playClose, playOpen, playSelect } from "@/lib/sfx";
import { cn } from "@/lib/utils";

type Item = { name: string; slug: string; tier_id: number | null; catalog: string; set: string | null };

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  // Global ⌘K / Ctrl+K
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === "Escape") {
        setOpen(false);
      }
    };
    const onOpen = () => setOpen(true);
    window.addEventListener("keydown", onKey);
    window.addEventListener("mj:open-search", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("mj:open-search", onOpen);
    };
  }, []);

  // Focus on open; reset query and hand focus BACK to whatever opened the palette
  // on close. Without the restore, focus fell to <body> and the next Tab
  // restarted from the top of the document.
  const openerRef = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (open) {
      playOpen();
      openerRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      const opener = openerRef.current;
      if (opener) playClose(); // only when it was actually open (opener is set on open)
      openerRef.current = null;
      if (opener?.isConnected) opener.focus();
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setQ(""); setActive(0);
    }
  }, [open]);

  // Server-side search across both catalogs (debounced) while the palette is open.
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/cards?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => setItems(d.cards ?? []))
        .catch(() => {});
    }, q.trim() ? 180 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [open, q]);

  const results = items;

  // Keep the highlighted row on screen as the arrow keys move past the visible list,
  // with a blip per move (throttled inside playSelect).
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`#cp-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  function go(i: Item) {
    playSelect();
    setOpen(false);
    router.push(`/cards/${i.slug}`);
  }

  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 p-4 pt-[12vh]"
      onClick={() => setOpen(false)}
    >
      <div
        className="font-modern pixel-panel palette-pop w-full max-w-xl overflow-hidden rounded-lg bg-background"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b-2 border-border/60 bg-accent/10 px-3 py-1.5 font-display text-sm uppercase tracking-wide text-accent">
          Select card
        </div>
        <div className="flex items-center gap-2 border-b border-border/50 px-3">
          <Search size={16} className="text-muted" />
          <input
            ref={inputRef}
            value={q}
            role="combobox"
            aria-expanded="true"
            aria-controls="cp-list"
            aria-activedescendant={results[active] ? `cp-opt-${active}` : undefined}
            aria-label="Search cards"
            onChange={(e) => { setQ(e.target.value); setActive(0); }}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") { e.preventDefault(); playSelect(); setActive((a) => Math.min(a + 1, results.length - 1)); }
              else if (e.key === "ArrowUp") { e.preventDefault(); playSelect(); setActive((a) => Math.max(a - 1, 0)); }
              else if (e.key === "Home") { e.preventDefault(); setActive(0); }
              else if (e.key === "End") { e.preventDefault(); setActive(Math.max(results.length - 1, 0)); }
              else if (e.key === "Enter" && results[active]) go(results[active]);
            }}
            placeholder="Search cards…"
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <kbd className="rounded-md border border-border/60 bg-foreground/5 px-1.5 py-0.5 text-[11px] leading-none text-muted">esc</kbd>
        </div>
        <ul id="cp-list" ref={listRef} role="listbox" aria-label="Matching cards" className="max-h-80 overflow-y-auto p-2">
          {results.map((i, idx) => (
            <li key={i.slug} role="presentation">
              <button
                id={`cp-opt-${idx}`}
                role="option"
                aria-selected={idx === active}
                tabIndex={-1}
                onMouseEnter={() => setActive(idx)}
                onClick={() => go(i)}
                className={cn(
                  "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm",
                  idx === active ? "bg-accent/15 text-accent" : "hover:bg-foreground/5"
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  {/* JRPG cursor: only the active row shows the ▶ (space is reserved so rows don't shift) */}
                  <span aria-hidden="true" className={cn("w-3 shrink-0 text-xs", idx === active ? "opacity-100" : "opacity-0")}>▶</span>
                  <span className="truncate">{i.name}</span>
                </span>
                <span className={cn("shrink-0 text-xs", idx === active ? "text-accent" : "text-muted")}>
                  {i.catalog === "mj-vault" ? "Vault"
                    : i.catalog === "kobe-vault" ? "Kobe Vault"
                    : i.catalog === "clemente-vault" ? "Clemente"
                    : i.catalog === "killebrew-vault" ? "Killebrew"
                    : i.catalog === "kobe-hierarchy" ? "Mamba"
                    : i.catalog === "mamba-hierarchy" ? `Mamba T${i.tier_id}`
                    : i.tier_id ? `Tier ${i.tier_id}` : ""}
                </span>
              </button>
            </li>
          ))}
          {results.length === 0 && <li role="presentation" className="px-3 py-6 text-center text-sm text-muted">No cards found. Try another name.</li>}
        </ul>
        <div className="flex items-center gap-4 border-t-2 border-border/60 bg-foreground/[0.03] px-3 py-1.5 font-data text-xs text-muted">
          <span>↑↓ MOVE</span>
          <span>⏎ SELECT</span>
          <span>ESC CLOSE</span>
        </div>
      </div>
    </div>
  );
}
