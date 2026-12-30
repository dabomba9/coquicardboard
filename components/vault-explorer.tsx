"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Search, Plus, Check, X } from "lucide-react";
import { toast } from "sonner";
import { CardThumb } from "@/components/card-thumb";
import { SavedViews } from "@/components/saved-views";
import { CompareToggle, CompareTray } from "@/components/compare";
import { ShareProgressButton } from "@/components/share-progress-button";
import { shareSummary } from "@/lib/share-summary";
import { ProgressPanel } from "@/components/progress-panel";
import type { Trophy } from "@/lib/progress";
import { WantHeart } from "@/components/want-heart";
import { quickAddOwned, undoQuickAdd } from "@/lib/actions/holdings";
import { ebaySearchUrl, outboundRel } from "@/lib/affiliate";
import { trackEvent, trackSearch } from "@/components/analytics";
import { EbayLink } from "@/components/ebay-link";
import { playConfirm, playError, playUndo } from "@/lib/sfx";
import { pixelBurstFrom } from "@/lib/pixel-burst";
import { cn } from "@/lib/utils";
import { saveScroll, takeScroll } from "@/lib/scroll-memory";
import { countColumns, isGridKey, nextGridIndex } from "@/lib/grid-nav";
import { activeFilterChips, vaultSearchParams, type VaultItem, type VaultParams, type SortKey, type Facet } from "@/lib/vault-filter";

export type VaultTile = VaultItem & { owned: boolean; forTrade: boolean; wanted: boolean };

// Back/forward detection for scroll restore. A popstate means the next mount of this
// list is a Back/Forward visit; any click means it is a fresh visit (start at the top).
let arrivedByHistory = false;
if (typeof window !== "undefined") {
  window.addEventListener("popstate", () => { arrivedByHistory = true; });
  document.addEventListener("click", () => { arrivedByHistory = false; }, true);
}
const currentUrlKey = () => window.location.pathname + window.location.search;

const SORTS: { key: SortKey; label: string }[] = [
  { key: "year", label: "Year ↑" },
  { key: "year_desc", label: "Year ↓" },
  { key: "name", label: "Name" },
  { key: "manufacturer", label: "Manufacturer" },
  { key: "cardType", label: "Card type" },
];
// Vault has no tiers; cycle a palette so each manufacturer facet reads distinctly.
const METER_VARS = ["var(--tier-1)", "var(--tier-2)", "var(--tier-3)", "var(--tier-4)", "var(--accent)", "var(--gold)"];

type Props = {
  tiles: VaultTile[];
  params: VaultParams;
  options: { manufacturers: string[]; cardTypes: string[]; years: number[] };
  facets: Facet[];
  total: number;
  pages: number;
  page: number;
  // Public path of this vault (/vault, /kobe-vault…). Links are built from it and
  // from `params`, not the router, so the CDN-cached copy renders the same hrefs.
  basePath: string;
  signedIn: boolean;
  ownedCount: number;
  variety: Trophy[];
  // Legend art shown behind the placeholder for cards with no verified image.
  placeholderArt?: string;
  // Player name for the eBay query. VaultItem carries no catalog, so the page
  // (which knows it) passes this, same as placeholderArt.
  player: string;
};

export function VaultExplorer({ tiles, params, options, facets, total, pages, page, basePath, signedIn, ownedCount, variety, placeholderArt, player }: Props) {
  const router = useRouter();
  const pathname = basePath;
  const [text, setText] = useState(params.q);
  const searchRef = useRef<HTMLInputElement>(null);
  const gridRef = useRef<HTMLDivElement>(null);
  const [ownedLocal, setOwnedLocal] = useState<Set<string>>(new Set());
  const [, startAdd] = useTransition();
  // Once the server hands us a fresh owned count (after a navigation/refresh) it
  // already includes our optimistic adds, so drop them instead of double counting.
  const [seenOwnedCount, setSeenOwnedCount] = useState(ownedCount);
  if (seenOwnedCount !== ownedCount) {
    setSeenOwnedCount(ownedCount);
    setOwnedLocal(new Set());
  }

  // Back from a card lands where the user left, not at the top of the grid.
  useEffect(() => {
    if (!arrivedByHistory) return;
    arrivedByHistory = false;
    const y = takeScroll(window.sessionStorage, currentUrlKey());
    if (y == null) return;
    const id = setTimeout(() => window.scrollTo(0, y), 60);
    return () => clearTimeout(id);
  }, []);

  const isOwned = (t: VaultTile) => t.owned || ownedLocal.has(t.id);

  // Build a URL from the current params with `overrides` applied. Any non-page
  // change resets to page 1; empty/default values drop the key.
  function hrefWith(overrides: Record<string, string | null>): string {
    const next = vaultSearchParams(params);
    for (const [k, v] of Object.entries(overrides)) {
      if (v === null || v === "") next.delete(k);
      else next.set(k, v);
    }
    if (!("page" in overrides)) next.delete("page");
    const qs = next.toString();
    return qs ? `${pathname}?${qs}` : pathname;
  }
  // Filter changes fetch a new server render; while it loads, dim the grid instead
  // of leaving stale cards looking final.
  const [filtering, startFilter] = useTransition();
  const goTo = (href: string) => startFilter(() => router.replace(href, { scroll: false }));
  const navigate = (overrides: Record<string, string | null>) => goTo(hrefWith(overrides));

  // Debounced free-text search → URL.
  const firstRun = useRef(true);
  useEffect(() => {
    if (firstRun.current) { firstRun.current = false; return; }
    const id = setTimeout(() => {
      const q = text.trim();
      if (q !== params.q) {
        goTo(hrefWith({ q: q || null }));
      }
    }, 200);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);
  // Analytics: record the search once the user has stopped typing (not every keystroke).
  useEffect(() => {
    if (!text.trim()) return;
    const id = setTimeout(() => trackSearch(text, "vault"), 1200);
    return () => clearTimeout(id);
  }, [text]);
  // Keep the box in sync if params change externally (e.g. Clear / back button).
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setText(params.q); }, [params.q]);

  // "/" jumps to the search box from anywhere on the page (unless already typing).
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)) return;
      e.preventDefault();
      searchRef.current?.focus();
      searchRef.current?.select();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // With a tile focused: arrows/Home/End move between tiles, "o" adds it to the collection.
  function onGridKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    const tile = (e.target as HTMLElement).closest<HTMLElement>("[data-tile-index]");
    const grid = gridRef.current;
    if (!tile || !grid) return;
    const links = Array.from(grid.querySelectorAll<HTMLElement>("[data-tile-index]"));
    if (isGridKey(e.key)) {
      e.preventDefault();
      const cols = countColumns(links.map((l) => l.getBoundingClientRect().top));
      const next = links[nextGridIndex(e.key, links.indexOf(tile), links.length, cols)];
      next?.focus();
      next?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "o" || e.key === "O") {
      const t = tiles[Number(tile.dataset.tileIndex)];
      if (!t) return;
      e.preventDefault();
      if (!signedIn) { toast.info("Sign in to track your collection"); return; }
      if (isOwned(t)) { toast.info("Already in your collection"); return; }
      quickAdd({ preventDefault() {}, stopPropagation() {} }, t);
    }
  }

  function quickAdd(e: { preventDefault(): void; stopPropagation(): void }, t: VaultTile) {
    e.preventDefault(); e.stopPropagation();
    if (isOwned(t)) return;
    startAdd(async () => {
      const res = await quickAddOwned(t.id);
      if (res?.error) { playError(); toast.error(res.error); return; }
      setOwnedLocal((prev) => new Set(prev).add(t.id));
      trackEvent("add_to_collection");
      playConfirm();
      pixelBurstFrom(document.querySelector(`[data-tile-index="${tiles.indexOf(t)}"]`));
      const holdingId = "holdingId" in res ? res.holdingId : undefined;
      toast.success("Added to your collection", holdingId ? {
        action: {
          label: "Undo",
          onClick: async () => {
            const undone = await undoQuickAdd(holdingId);
            if (undone.error) { playError(); toast.error(undone.error); return; }
            playUndo();
            setOwnedLocal((prev) => { const next = new Set(prev); next.delete(t.id); return next; });
          },
        },
      } : undefined);
    });
  }

  const selectCls =
    "h-9 rounded-full border border-border/60 bg-foreground/[0.03] px-3 text-sm text-foreground transition-colors hover:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";
  const shareData = signedIn ? shareSummary(facets, ownedCount + ownedLocal.size) : null;
  const chips = activeFilterChips(params);
  const hasFilters = chips.length > 0;

  return (
    <div className="mt-6">
      {signedIn && <ProgressPanel owned={ownedCount + ownedLocal.size} variety={variety} storageKey={basePath} />}
      {/* Progress facets — overall + per-manufacturer collection meters (click to filter) */}
      {signedIn && shareData && (
        <div className="mb-2 flex justify-end">
          <ShareProgressButton summary={shareData} title={`${player} cards`} />
        </div>
      )}
      {signedIn && (
        <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
          {facets.map((f, i) => (
            <button
              key={f.label}
              onClick={() => navigate({ manufacturer: params.manufacturer === f.manufacturer ? null : f.manufacturer || null })}
              className={cn(
                "rounded-2xl border border-border/50 bg-card p-3 text-left transition-transform hover:-translate-y-0.5",
                params.manufacturer === f.manufacturer && f.manufacturer !== "" && "border-accent"
              )}
            >
              <div className="truncate font-sans text-[9px] uppercase tracking-wide text-muted">{f.label}</div>
              <div className="mt-1 font-data text-base leading-none">{f.owned}/{f.total}</div>
              <div className="meter mt-2" style={{ ["--meter" as string]: f.label === "Collected" ? "var(--accent)" : METER_VARS[i % METER_VARS.length] } as React.CSSProperties}>
                <span style={{ width: `${f.pct}%` }} />
              </div>
            </button>
          ))}
        </div>
      )}

      {/* Controls — modern command bar */}
      <div className="font-modern sticky top-20 z-10 mb-6 rounded-2xl border border-border/45 bg-background/70 px-4 py-3 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.30)] backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative max-w-xs flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
            <input
              ref={searchRef}
              aria-keyshortcuts="/"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Search name or card number…"
              onKeyDown={(e) => { if (e.key === "Escape") e.currentTarget.blur(); }}
              className="h-9 w-full rounded-full border border-border/60 bg-foreground/[0.03] pl-9 pr-9 text-sm text-foreground transition-colors placeholder:text-muted hover:border-border focus:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {!text && (
              <kbd aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 hidden -translate-y-1/2 rounded border border-border/60 px-1.5 text-[10px] leading-4 text-muted sm:block">/</kbd>
            )}
          </div>
          <select value={params.cardType} onChange={(e) => navigate({ type: e.target.value || null })} className={selectCls} aria-label="Card type">
            <option value="">All types</option>
            {options.cardTypes.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
          <select value={params.year} onChange={(e) => navigate({ year: e.target.value || null })} className={selectCls} aria-label="Year">
            <option value="">All years</option>
            {options.years.map((y) => <option key={y} value={String(y)}>{y}</option>)}
          </select>
          <select value={params.ownership} onChange={(e) => navigate({ ownership: e.target.value === "all" ? null : e.target.value })} disabled={!signedIn} className={selectCls} aria-label="Ownership">
            <option value="all">All</option>
            <option value="owned">Owned</option>
            <option value="needed">Needed</option>
          </select>
          <div className="ml-auto flex items-center gap-2 text-sm">
            <label className="flex items-center gap-1.5 text-muted"><input type="checkbox" checked={params.hasImage} onChange={(e) => navigate({ img: e.target.checked ? "1" : null })} /> Has image</label>
            <span className="text-muted">Sort</span>
            <select value={params.sort} onChange={(e) => navigate({ sort: e.target.value === "year" ? null : e.target.value })} className={selectCls} aria-label="Sort">
              {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
            </select>
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {chips.map((chip) => (
            <button
              key={chip.id}
              type="button"
              onClick={() => navigate(chip.clear)}
              aria-label={`Remove filter: ${chip.label}`}
              className="inline-flex items-center gap-1 rounded-full border border-accent/40 bg-accent/10 py-1 pl-3 pr-2 text-xs font-medium text-accent transition-colors hover:bg-accent/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {chip.label}
              <X size={12} aria-hidden="true" />
            </button>
          ))}
          <SavedViews basePath={pathname} params={params} />
          {hasFilters && (
            <Link href={pathname} replace scroll={false} className="font-sans text-[9px] uppercase text-muted underline hover:text-foreground">Clear</Link>
          )}
          <span className="ml-auto font-data text-sm text-muted" role="status" aria-live="polite">
            {filtering ? "Loading…" : `${total.toLocaleString()} cards${signedIn ? ` · ${(ownedCount + ownedLocal.size).toLocaleString()} owned` : ""}`}
          </span>
        </div>
      </div>

      {/* Results */}
      {total === 0 ? (
        <div className="py-12 text-center">
          <p className="font-display text-xl uppercase text-accent">No cards found</p>
          <p className="mt-1 text-sm text-foreground">Nothing matches{hasFilters ? " these filters" : ""}.</p>
          {chips.length > 0 && (
            <p className="mx-auto mt-1 max-w-sm text-xs text-muted">
              Try removing one: {chips.map((c) => c.label).join(" · ")}
            </p>
          )}
          {hasFilters && (
            <Link href={pathname} replace scroll={false} className="pixel-btn pixel-btn--secondary mt-5 inline-block px-4 py-1.5 text-sm text-foreground transition-colors hover:border-accent hover:text-accent">
              <span className="blink-cursor">Continue? ▶ Clear all filters</span>
            </Link>
          )}
        </div>
      ) : (
        <>
          <div
            ref={gridRef}
            onKeyDown={onGridKeyDown}
            aria-busy={filtering}
            className={cn("grid grid-cols-2 gap-3 transition-opacity duration-150 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8", filtering && "pointer-events-none opacity-40")}
          >
            {tiles.map((c, i) => {
              const owned = isOwned(c);
              return (
                // The <Link> covers the thumb only; the badges and buttons are its
                // SIBLINGS. Previously the Link wrapped everything, which nested a
                // <button> — and would have nested the eBay <a> — inside an anchor.
                // That's invalid and browsers mangle it.
                <div key={c.id} className="group relative">
                  <Link href={`/cards/${c.slug}`} data-tile-index={i} className="block scroll-mb-24 scroll-mt-44" onClick={() => saveScroll(window.sessionStorage, currentUrlKey(), window.scrollY)}>
                    <CardThumb
                      card={{
                        name: c.name ?? "",
                        card_number: c.cardNumber,
                        year: c.year,
                        tier_id: 4,
                        image_url: c.frontImage,
                        sets: c.manufacturer ? { name: c.manufacturer } : null,
                      }}
                      placeholderArt={placeholderArt}
                      priority={i < 2}
                      className="transition-transform group-hover:-translate-y-1"
                    />
                  </Link>
                  {owned && (
                    <span className="pointer-events-none absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--gold)] text-black"><Check size={12} /></span>
                  )}
                  <CompareToggle slug={c.slug} name={c.name ?? "this card"} className="absolute left-1 top-1" />
                  {c.forTrade && (
                    <span className="pointer-events-none absolute left-9 top-1.5 rounded-full bg-accent px-1.5 text-[9px] font-bold uppercase text-black">T</span>
                  )}
                  {!owned && (
                    <button
                      aria-label={signedIn ? "Add to my collection" : "Sign in to add"}
                      onClick={(e) => { if (signedIn) { quickAdd(e, c); } else { e.preventDefault(); e.stopPropagation(); router.push("/login"); } }}
                      title={signedIn ? "Add to my collection" : "Sign in to add"}
                      className="absolute bottom-1 right-1 flex h-7 w-7 items-center justify-center rounded-full border border-border/60 bg-background/85 text-muted backdrop-blur transition-opacity hover:text-accent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                    >
                      <Plus size={15} />
                    </button>
                  )}
                  {!owned && <WantHeart cardId={c.id} wanted={c.wanted} signedIn={signedIn} className="absolute bottom-1 right-9" />}
                  {/* Buy link — most useful under the "Needed" filter, where every
                      tile is a card the collector wants and doesn't own. */}
                  <EbayLink
                    href={ebaySearchUrl(`${c.name ?? ""} ${player}`, `${c.slug}:vault`)}
                    cardSlug={c.slug}
                    linkKind="vault"
                    rel={outboundRel}
                    ariaLabel={`Find ${c.name ?? "this card"} on eBay`}
                    title="Find on eBay"
                    className="absolute bottom-1 left-1 flex h-7 items-center rounded-full border border-border/60 bg-background/85 px-2 text-[10px] font-medium text-muted backdrop-blur transition-opacity hover:text-accent opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus:opacity-100"
                  >
                    eBay ↗
                  </EbayLink>
                </div>
              );
            })}
          </div>

          <div className="mt-8 flex items-center justify-center gap-4">
            {page > 1 ? (
              <Link href={hrefWith({ page: page - 1 === 1 ? "" : String(page - 1) })} scroll className="rounded-full border border-border/60 px-4 py-1.5 text-sm text-muted transition-colors hover:border-border hover:text-foreground">‹ Prev</Link>
            ) : (
              <span aria-disabled="true" className="rounded-full border border-border/60 px-4 py-1.5 text-sm text-muted opacity-40">‹ Prev</span>
            )}
            <span className="font-data text-sm text-muted">Page {page} of {pages}</span>
            {page < pages ? (
              <Link href={hrefWith({ page: String(page + 1) })} scroll className="rounded-full border border-border/60 px-4 py-1.5 text-sm text-muted transition-colors hover:border-border hover:text-foreground">Next ›</Link>
            ) : (
              <span aria-disabled="true" className="rounded-full border border-border/60 px-4 py-1.5 text-sm text-muted opacity-40">Next ›</span>
            )}
          </div>
          {/* Every page, linked — on the plain catalog view only (the one whose pages
              are self-canonical; see vaultCanonical). With prev/next alone, a card on
              page 200 sat 200 clicks from the hub and search engines stopped short of
              it ("Discovered – currently not indexed"). Now every card is two clicks away. */}
          {!hasFilters && params.sort === "year" && pages > 1 && (
            <nav aria-label="All pages" className="mx-auto mt-4 flex max-w-3xl flex-wrap justify-center gap-x-1.5 gap-y-1 font-data text-xs">
              {Array.from({ length: pages }, (_, i) => i + 1).map((n) =>
                n === page ? (
                  <span key={n} aria-current="page" className="px-1 text-foreground">{n}</span>
                ) : (
                  <Link key={n} href={hrefWith({ page: n === 1 ? "" : String(n) })} className="px-2.5 py-2 text-muted hover:text-accent">{n}</Link>
                )
              )}
            </nav>
          )}
        </>
      )}
      <CompareTray />
    </div>
  );
}
