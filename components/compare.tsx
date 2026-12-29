"use client";

import Link from "next/link";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Columns2, Check, X } from "lucide-react";
import { toast } from "sonner";
import { COMPARE_KEY, MAX_COMPARE, compareHref, parseCompareList, toggleCompare } from "@/lib/compare";
import { cn } from "@/lib/utils";

const EVENT = "cc-compare-change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(EVENT, cb); };
}
const snapshot = () => { try { return window.localStorage.getItem(COMPARE_KEY); } catch { return null; } };

export function useCompareList() {
  const raw = useSyncExternalStore(subscribe, snapshot, () => null);
  const list = useMemo(() => parseCompareList(raw), [raw]);
  const write = (next: string[]) => {
    try {
      window.localStorage.setItem(COMPARE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(EVENT));
    } catch {
      toast.error("Couldn't update compare — your browser is blocking local storage.");
    }
  };
  return {
    list,
    toggle: (slug: string) => {
      const r = toggleCompare(list, slug);
      if (r.full) { toast.info(`You can compare up to ${MAX_COMPARE} cards — remove one first.`); return; }
      write(r.list);
    },
    clear: () => write([]),
  };
}

/** Small corner button on a vault tile that adds/removes the card from the compare list. */
export function CompareToggle({ slug, name, className }: { slug: string; name: string; className?: string }) {
  const { list, toggle } = useCompareList();
  const on = list.includes(slug);
  return (
    <button
      type="button"
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggle(slug); }}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from compare` : `Compare ${name}`}
      title={on ? "Remove from compare" : "Add to compare"}
      className={cn(
        "flex h-7 w-7 items-center justify-center rounded-full border backdrop-blur transition-opacity focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        on
          ? "border-accent bg-accent text-black opacity-100"
          : "border-border/60 bg-background/85 text-muted opacity-100 hover:text-accent sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100",
        className
      )}
    >
      {on ? <Check size={14} /> : <Columns2 size={14} />}
    </button>
  );
}

/** Labelled button for a card's own page (the tile toggle is icon-only). */
export function CompareButton({ slug, name }: { slug: string; name: string }) {
  const { list, toggle } = useCompareList();
  const on = list.includes(slug);
  return (
    <button
      type="button"
      onClick={() => toggle(slug)}
      aria-pressed={on}
      aria-label={on ? `Remove ${name} from compare` : `Compare ${name}`}
      className={cn(
        "inline-flex h-10 items-center gap-2 rounded-md border px-4 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        on ? "border-accent bg-accent/15 text-accent" : "border-border/60 hover:border-border"
      )}
    >
      {on ? <Check size={15} aria-hidden="true" /> : <Columns2 size={15} aria-hidden="true" />}
      {on ? "In compare" : "Compare"}
    </button>
  );
}

/** Floating bar that appears once at least one card is picked. `abovePhoneBar` leaves room for the card page's sticky action bar. */
export function CompareTray({ abovePhoneBar = false }: { abovePhoneBar?: boolean }) {
  const { list, clear } = useCompareList();
  const [offset, setOffset] = useState(0);

  // Sit above the phone bottom nav (and the card-page action bar never coexists with the vault).
  useEffect(() => {
    const nav = document.getElementById("mobile-bottom-nav");
    const measure = () => setOffset(nav && getComputedStyle(nav).display !== "none" ? nav.offsetHeight : 0);
    measure();
    const ro = nav ? new ResizeObserver(measure) : null;
    if (nav) ro?.observe(nav);
    window.addEventListener("resize", measure);
    return () => { ro?.disconnect(); window.removeEventListener("resize", measure); };
  }, []);

  if (list.length === 0) return null;
  const ready = list.length >= 2;
  return (
    <div
      role="region"
      aria-label="Compare cards"
      style={{ bottom: offset + 12 }}
      className={cn("fixed inset-x-0 z-20 flex justify-center px-3 pointer-events-none", abovePhoneBar && "-translate-y-14 lg:translate-y-0")}
    >
      <div className="pointer-events-auto flex items-center gap-3 rounded-full border border-border/50 bg-card/95 py-2 pl-4 pr-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl">
        <span className="text-sm" role="status" aria-live="polite">
          <span className="font-data text-base text-accent">{list.length}</span>
          <span className="text-muted"> / {MAX_COMPARE} to compare</span>
        </span>
        {ready ? (
          <Link href={compareHref(list)} className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-black hover:brightness-110">Compare</Link>
        ) : (
          <span className="text-xs text-muted">Pick one more</span>
        )}
        <button type="button" onClick={clear} aria-label="Clear compare list" className="rounded-full p-2 text-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring">
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
