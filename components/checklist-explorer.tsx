"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { ChecklistRow } from "@/components/checklist-row";
import { ChecklistCardForm } from "@/components/checklist-card-form";
import { Button } from "@/components/ui/primitives";
import {
  CHECKLIST_FILTERS,
  NUMBERED_SECTIONS,
  type ChecklistFilter,
  type ChecklistItem,
  type NumberedSection,
} from "@/lib/checklist-types";
import { cn } from "@/lib/utils";

// The checklist itself. Built from the same vocabulary as the other catalogs:
// facet meters up top (click to filter), the sticky command bar, then card rows.
// Ticks are server state (holdings / user_cards), so they follow you between
// devices — unlike the original checklist, which lived in one browser.

type SectionKey = NumberedSection | "mine";

// Each set gets its own meter colour, the way the vault cycles manufacturers.
const METER: Record<SectionKey, string> = {
  silver: "var(--tier-1)",
  timepieces: "var(--tier-3)",
  wizards: "var(--tier-2)",
  mine: "var(--tier-4)",
};

export function ChecklistExplorer({
  items,
  signedIn,
  userId,
  snapshot,
  placeholderArt,
}: {
  items: ChecklistItem[];
  signedIn: boolean;
  userId: string | null;
  snapshot: string | null;
  placeholderArt?: string;
}) {
  const [filter, setFilter] = useState<ChecklistFilter>("all");
  const [section, setSection] = useState<SectionKey | null>(null);
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const router = useRouter();

  const totalOwned = items.filter((i) => i.owned).length;

  const facets = useMemo(() => {
    const rows = NUMBERED_SECTIONS.filter((s) => s.key !== "mine" || signedIn).map((s) => {
      const inSection = items.filter((i) => i.section === s.key);
      const owned = inSection.filter((i) => i.owned).length;
      const total = s.total ?? inSection.length;
      return {
        key: s.key as SectionKey,
        label: s.title,
        owned,
        total,
        pct: total > 0 ? (owned / total) * 100 : 0,
      };
    });
    return [
      {
        key: null,
        label: "Collected",
        owned: totalOwned,
        total: items.length,
        pct: items.length > 0 ? (totalOwned / items.length) * 100 : 0,
      },
      ...rows,
    ];
  }, [items, signedIn, totalOwned]);

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (section && i.section !== section) return false;
      if (filter === "need" && i.owned) return false;
      if (filter === "owned" && !i.owned) return false;
      if (filter === "listed" && i.listings.length === 0) return false;
      if (filter === "auction" && !i.auction) return false;
      if (filter === "photos" && i.photos.length === 0) return false;
      if (q && !`${i.label} ${i.name} ${i.note}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [items, filter, section, query]);

  const hasFilters = filter !== "all" || section !== null || query.trim() !== "";
  function clearAll() {
    setFilter("all");
    setSection(null);
    setQuery("");
  }

  return (
    <div className="mt-6">
      {/* Progress facets — overall + per-set meters (click to filter) */}
      <div className="mb-5 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {facets.map((f) => (
          <button
            key={f.label}
            onClick={() => setSection(f.key === section ? null : f.key)}
            className={cn(
              "rounded-2xl border border-border/50 bg-card p-3 text-left transition-transform hover:-translate-y-0.5",
              f.key !== null && section === f.key && "border-accent"
            )}
          >
            <div className="truncate font-sans text-[9px] uppercase tracking-wide text-muted">
              {f.label}
            </div>
            <div className="mt-1 font-data text-base leading-none">
              {f.owned}/{f.total}
            </div>
            <div
              className="meter mt-2"
              style={
                {
                  ["--meter" as string]: f.key === null ? "var(--accent)" : METER[f.key],
                } as React.CSSProperties
              }
            >
              <span style={{ width: `${f.pct}%` }} />
            </div>
          </button>
        ))}
      </div>

      {/* Controls — the same sticky command bar the vault uses */}
      <div className="font-modern sticky top-20 z-10 mb-6 rounded-2xl border border-border/45 bg-background/70 px-4 py-3 shadow-[0_8px_30px_-12px_rgba(0,0,0,0.30)] backdrop-blur-xl">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative max-w-xs flex-1">
            <Search
              size={15}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
              aria-hidden="true"
            />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search name, number or note…"
              aria-label="Search this checklist"
              className="h-9 w-full rounded-full border border-border/60 bg-foreground/[0.03] pl-9 pr-3.5 text-sm text-foreground transition-colors placeholder:text-muted hover:border-border focus:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
          </div>

          {CHECKLIST_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-xs transition-colors",
                filter === f.key
                  ? "border-accent/40 bg-accent/10 font-medium text-accent"
                  : "border-border/60 text-muted hover:border-border hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-1.5">
          {section && (
            <span className="rounded-full border border-accent/40 bg-accent/10 px-3 py-1 text-xs font-medium text-accent">
              {NUMBERED_SECTIONS.find((s) => s.key === section)?.title}
            </span>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearAll}
              className="font-sans text-[9px] uppercase text-muted underline hover:text-foreground"
            >
              Clear
            </button>
          )}
          <span className="ml-auto font-data text-sm text-muted">
            {shown.length.toLocaleString()} shown
            {signedIn ? ` · ${totalOwned.toLocaleString()} owned` : ""}
          </span>
        </div>
      </div>

      {NUMBERED_SECTIONS.map((meta) => {
        const rows = shown.filter((i) => i.section === meta.key);
        const isMine = meta.key === "mine";
        if (rows.length === 0 && !(isMine && signedIn && !section && !query.trim())) return null;

        return (
          <section key={meta.key} className="mb-10">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm uppercase tracking-tight">{meta.title}</h2>
              <span className="font-data text-xs text-muted">
                {rows.filter((r) => r.owned).length}/{rows.length} shown
              </span>
            </div>
            <p className="mt-1 text-xs text-muted">{meta.blurb}</p>

            {isMine && signedIn && (
              <div className="mt-3">
                {adding ? (
                  <div className="rounded-2xl border border-border/50 bg-card p-4">
                    <ChecklistCardForm
                      mode="add"
                      onDone={() => {
                        setAdding(false);
                        router.refresh();
                      }}
                      onCancel={() => setAdding(false)}
                    />
                  </div>
                ) : (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus size={14} />
                    Add a card
                  </Button>
                )}
              </div>
            )}

            {rows.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {rows.map((item, i) => (
                  <ChecklistRow
                    key={`${item.kind}-${item.id}`}
                    item={item}
                    items={items}
                    signedIn={signedIn}
                    userId={userId}
                    placeholderArt={placeholderArt}
                    priority={i === 0 && meta.key === "silver"}
                  />
                ))}
              </ul>
            ) : (
              isMine &&
              signedIn && (
                <p className="mt-3 text-xs text-muted">
                  Nothing added yet. Anything you add here is yours alone.
                </p>
              )
            )}
          </section>
        );
      })}

      {shown.length === 0 && (
        <p className="py-10 text-center text-sm text-muted">No cards match your filters.</p>
      )}

      <p className="mt-10 text-xs leading-relaxed text-muted">
        Ticks and photos are saved to your account, so they follow you between devices. The eBay
        links under each card run a live search. Listings shown inline are a snapshot from{" "}
        {snapshot ?? "the import date"} and may already be sold — treat them as history, not
        availability. Prices refresh through the app&apos;s own eBay pipeline.
      </p>
    </div>
  );
}
