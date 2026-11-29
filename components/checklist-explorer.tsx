"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { ChecklistRow } from "@/components/checklist-row";
import { ChecklistCardForm } from "@/components/checklist-card-form";
import { Button, Input, Panel } from "@/components/ui/primitives";
import {
  CHECKLIST_FILTERS,
  NUMBERED_SECTIONS,
  type ChecklistFilter,
  type ChecklistItem,
} from "@/lib/checklist-types";
import { cn } from "@/lib/utils";

// The checklist itself: per-set progress, filters, and the three seeded sections
// plus anything you've added. Ticks are server state (holdings / user_cards), so
// they follow you between devices — unlike the artifact, which kept them in one
// browser's localStorage.

export function ChecklistExplorer({
  items,
  signedIn,
  userId,
  snapshot,
}: {
  items: ChecklistItem[];
  signedIn: boolean;
  userId: string | null;
  snapshot: string | null;
}) {
  const [filter, setFilter] = useState<ChecklistFilter>("all");
  const [query, setQuery] = useState("");
  const [adding, setAdding] = useState(false);
  const router = useRouter();

  const progress = useMemo(
    () =>
      NUMBERED_SECTIONS.filter((s) => s.total != null).map((s) => {
        const inSection = items.filter((i) => i.section === s.key);
        return {
          key: s.key,
          title: s.title,
          owned: inSection.filter((i) => i.owned).length,
          total: s.total as number,
        };
      }),
    [items]
  );

  const totalOwned = items.filter((i) => i.owned).length;

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((i) => {
      if (filter === "need" && i.owned) return false;
      if (filter === "owned" && !i.owned) return false;
      if (filter === "listed" && i.listings.length === 0) return false;
      if (filter === "auction" && !i.auction) return false;
      if (filter === "photos" && i.photos.length === 0) return false;
      if (q) {
        const hay = `${i.label} ${i.name} ${i.note}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [items, filter, query]);

  return (
    <>
      <Panel className="mt-6 p-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <span className="text-sm text-muted">
            <span className="font-num text-2xl leading-none text-foreground">{totalOwned}</span> of{" "}
            {items.length} owned
          </span>
          {!signedIn && (
            <span className="text-[11px] text-muted">Sign in to tick cards off and add photos.</span>
          )}
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          {progress.map((p) => (
            <div key={p.key}>
              <div className="flex items-baseline justify-between gap-2 text-[11px]">
                <span className="text-muted">{p.title}</span>
                <span className="font-num text-foreground">
                  {p.owned} / {p.total}
                  <span className="ml-1 text-muted">
                    {p.owned === p.total ? "complete" : `${p.total - p.owned} to go`}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10">
                <div
                  className="h-full rounded-full bg-accent transition-[width] duration-300"
                  style={{ width: `${Math.min(100, (p.owned / p.total) * 100)}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-2">
          {CHECKLIST_FILTERS.map((f) => (
            <button
              key={f.key}
              type="button"
              aria-pressed={filter === f.key}
              onClick={() => setFilter(f.key)}
              className={cn(
                "rounded-full border px-3 py-1 text-[11px] transition-colors",
                filter === f.key
                  ? "border-foreground bg-foreground text-background"
                  : "border-border/60 text-muted hover:border-border hover:text-foreground"
              )}
            >
              {f.label}
            </button>
          ))}

          <div className="relative ml-auto w-full sm:w-56">
            <Search
              size={13}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
            />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search this checklist"
              aria-label="Search this checklist"
              className="h-9 pl-8 text-xs"
            />
          </div>
        </div>
      </Panel>

      {NUMBERED_SECTIONS.map((section) => {
        const rows = shown.filter((i) => i.section === section.key);
        const isMine = section.key === "mine";
        // "Cards you added" stays visible when signed in so the add button has a
        // home; the seeded sections hide when a filter empties them.
        if (rows.length === 0 && !(isMine && signedIn)) return null;

        return (
          <section key={section.key} className="mt-8">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="font-display text-sm uppercase tracking-tight">{section.title}</h2>
              <span className="font-num text-[11px] text-muted">
                {rows.filter((r) => r.owned).length} / {rows.length} shown
              </span>
            </div>
            <p className="mt-1 text-[11px] text-muted">{section.blurb}</p>

            {isMine && signedIn && (
              <div className="mt-3">
                {adding ? (
                  <Panel className="p-3">
                    <ChecklistCardForm
                      mode="add"
                      onDone={() => {
                        setAdding(false);
                        router.refresh();
                      }}
                      onCancel={() => setAdding(false)}
                    />
                  </Panel>
                ) : (
                  <Button type="button" size="sm" variant="secondary" onClick={() => setAdding(true)}>
                    <Plus size={13} />
                    Add a card
                  </Button>
                )}
              </div>
            )}

            {rows.length > 0 ? (
              <ul className="mt-3 space-y-2">
                {rows.map((item) => (
                  <ChecklistRow
                    key={`${item.kind}-${item.id}`}
                    item={item}
                    signedIn={signedIn}
                    userId={userId}
                  />
                ))}
              </ul>
            ) : (
              isMine &&
              signedIn && (
                <p className="mt-3 text-[11px] text-muted">
                  Nothing added yet. Anything you add here is yours alone.
                </p>
              )
            )}
          </section>
        );
      })}

      {shown.length === 0 && (
        <p className="mt-8 text-center text-xs text-muted">Nothing matches this filter.</p>
      )}

      <p className="mt-10 text-[11px] leading-relaxed text-muted">
        Ticks and photos are saved to your account, so they follow you between devices. The eBay
        links under each card run a live search. Listings shown inline are a snapshot from{" "}
        {snapshot ?? "the import date"} and may already be sold — treat them as history, not
        availability. Prices refresh through the app&apos;s own eBay pipeline.
      </p>
    </>
  );
}
