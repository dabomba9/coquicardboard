"use client";

import { useEffect, useRef, useState } from "react";
import { trackSearch } from "@/components/analytics";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { playClose, playOpen, playSelect } from "@/lib/sfx";
import { addRecent, parseRecent, rowDetail } from "@/lib/card-search";
import { cn } from "@/lib/utils";

type Item = { name: string; slug: string; tier_id: number | null; catalog: string; year?: number | null; set: string | null };
// A row is either a card or a past search the visitor can re-run.
type Row = { kind: "card"; item: Item } | { kind: "recent"; q: string };
const RECENT_KEY = "cc-recent-searches";

export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(0);
  const [recent, setRecent] = useState<string[]>([]);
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
      // eslint-disable-next-line react-hooks/set-state-in-effect
      try { setRecent(parseRecent(window.localStorage.getItem(RECENT_KEY))); } catch { setRecent([]); }
      openerRef.current = document.activeElement as HTMLElement | null;
      setTimeout(() => inputRef.current?.focus(), 10);
    } else {
      const opener = openerRef.current;
      if (opener) playClose(); // only when it was actually open (opener is set on open)
      openerRef.current = null;
      if (opener?.isConnected) opener.focus();
      setQ(""); setActive(0);
    }
  }, [open]);

  const trackTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  // Server-side search across both catalogs (debounced) while the palette is open.
  useEffect(() => {
    if (!open) return;
    const ctrl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/cards?q=${encodeURIComponent(q.trim())}`, { signal: ctrl.signal })
        .then((r) => r.json())
        .then((d) => {
          const cards = d.cards ?? [];
          setItems(cards);
          // Record the search once the user has paused (each new keystroke clears this).
          clearTimeout(trackTimer.current);
          if (q.trim()) trackTimer.current = setTimeout(() => trackSearch(q, "palette", cards.length), 900);
        })
        .catch(() => {});
    }, q.trim() ? 180 : 0);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [open, q]);

  // With nothing typed, past searches come first, then the default grails.
  const results: Row[] = [
    ...(q.trim() ? [] : recent.map((r): Row => ({ kind: "recent", q: r }))),
    ...items.map((item): Row => ({ kind: "card", item })),
  ];

  // Keep the highlighted row on screen as the arrow keys move past the visible list,
  // with a blip per move (throttled inside playSelect).
  const listRef = useRef<HTMLUListElement>(null);
  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`#cp-opt-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  function go(row: Row) {
    playSelect();
    if (row.kind === "recent") { setQ(row.q); setActive(0); return; }
    // Remember what was typed to find this card, so the next visit can re-run it.
    if (q.trim()) {
      const next = addRecent(recent, q);
      setRecent(next);
      try { window.localStorage.setItem(RECENT_KEY, JSON.stringify(next)); } catch {}
    }
    setOpen(false);
    router.push(`/cards/${row.item.slug}`);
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
            placeholder="Try “1986 fleer rookie”…"
            className="h-12 w-full bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
          />
          <kbd className="rounded-md border border-border/60 bg-foreground/5 px-1.5 py-0.5 text-[11px] leading-none text-muted">esc</kbd>
        </div>
        <ul id="cp-list" ref={listRef} role="listbox" aria-label="Matching cards" className="max-h-80 overflow-y-auto p-2">
          {results.map((row, idx) => {
            const isActive = idx === active;
            const item = row.kind === "card" ? row.item : null;
            const detail = item ? rowDetail(item) : null;
            return (
              <li key={row.kind === "card" ? row.item.slug : `recent:${row.q}`} role="presentation">
                <button
                  id={`cp-opt-${idx}`}
                  role="option"
                  aria-selected={isActive}
                  tabIndex={-1}
                  onMouseEnter={() => setActive(idx)}
                  onClick={() => go(row)}
                  className={cn(
                    "flex w-full items-center justify-between gap-3 rounded-md px-3 py-2 text-left text-sm",
                    isActive ? "bg-accent/15 text-accent" : "hover:bg-foreground/5"
                  )}
                >
                  <span className="flex min-w-0 items-center gap-2">
                    {/* JRPG cursor: only the active row shows the ▶ (space is reserved so rows don't shift) */}
                    <span aria-hidden="true" className={cn("w-3 shrink-0 text-xs", isActive ? "opacity-100" : "opacity-0")}>▶</span>
                    {item ? (
                      <span className="min-w-0">
                        <span className="block truncate">{item.name}</span>
                        {detail && <span className={cn("block truncate text-xs", isActive ? "text-accent/80" : "text-muted")}>{detail}</span>}
                      </span>
                    ) : (
                      <span className="truncate text-muted"><span aria-hidden="true">↺ </span><span className="sr-only">Recent search: </span>{row.kind === "recent" ? row.q : ""}</span>
                    )}
                  </span>
                  {item && (
                    <span className={cn("shrink-0 text-xs", isActive ? "text-accent" : "text-muted")}>
                      {item.catalog === "mj-vault" ? "Vault"
                        : item.catalog === "kobe-vault" ? "Kobe Vault"
                        : item.catalog === "clemente-vault" ? "Clemente"
                        : item.catalog === "killebrew-vault" ? "Killebrew"
                        : item.catalog === "kobe-hierarchy" ? "Mamba"
                        : item.catalog === "mamba-hierarchy" ? `Mamba T${item.tier_id}`
                        : item.catalog === "brady-hierarchy" ? `Brady T${item.tier_id}`
                        : item.tier_id ? `Tier ${item.tier_id}` : ""}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
          {results.length === 0 && <li role="presentation" className="px-3 py-6 text-center text-sm text-muted">No cards found. Try fewer words, or a year like “1986 fleer”.</li>}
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
