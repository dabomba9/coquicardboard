"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Bookmark, X } from "lucide-react";
import { toast } from "sonner";
import { activeFilterChips, type VaultParams } from "@/lib/vault-filter";
import { addView, parseViews, removeView, suggestName, viewQuery, viewsStorageKey, MAX_NAME, MAX_VIEWS } from "@/lib/saved-views";
import { cn } from "@/lib/utils";

const CHANGE_EVENT = "cc-saved-views-change";

function subscribe(cb: () => void) {
  window.addEventListener("storage", cb);
  window.addEventListener(CHANGE_EVENT, cb);
  return () => { window.removeEventListener("storage", cb); window.removeEventListener(CHANGE_EVENT, cb); };
}

/**
 * "Views" menu for a vault: save the current filters + sort under a name and jump back
 * to them later. Stored in this browser only (localStorage), per vault — nothing is sent
 * to the server.
 */
export function SavedViews({ basePath, params }: { basePath: string; params: VaultParams }) {
  const key = viewsStorageKey(basePath);
  const raw = useSyncExternalStore(
    subscribe,
    () => { try { return window.localStorage.getItem(key); } catch { return null; } },
    () => null
  );
  const views = useMemo(() => parseViews(raw), [raw]);
  const [open, setOpen] = useState(false);
  const [naming, setNaming] = useState(false);
  const [name, setName] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);

  const chips = activeFilterChips(params);
  const qs = viewQuery(params);
  const current = views.find((v) => v.qs === qs);
  const canSave = qs !== "" && !current;

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => { if (!rootRef.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); setNaming(false); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [open]);

  function write(next: ReturnType<typeof parseViews>) {
    try {
      window.localStorage.setItem(key, JSON.stringify(next));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      toast.error("Couldn't save — your browser is blocking local storage.");
    }
  }

  function save(e: React.FormEvent) {
    e.preventDefault();
    write(addView(views, name || suggestName(chips.map((c) => c.label)), qs, crypto.randomUUID()));
    toast.success("View saved");
    setNaming(false);
    setName("");
  }

  const hrefFor = (q: string) => (q ? `${basePath}?${q}` : basePath);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          current ? "border-accent/50 bg-accent/10 text-accent" : "border-border/60 bg-foreground/[0.03] text-foreground hover:border-border"
        )}
      >
        <Bookmark size={14} aria-hidden="true" />
        {current ? current.name : "Views"}
        {views.length > 0 && !current && <span className="font-data text-[10px] text-muted">{views.length}</span>}
      </button>

      {open && (
        <div role="menu" className="absolute left-0 top-11 z-20 w-72 rounded-2xl border border-border/50 bg-card p-2 shadow-[0_12px_40px_-12px_rgba(0,0,0,0.45)]">
          {views.length === 0 && !canSave && (
            <p className="px-2 py-3 text-xs text-muted">Pick some filters, then save them here to come back in one tap.</p>
          )}
          {views.map((v) => (
            <div key={v.id} className={cn("group flex items-center rounded-xl", v.qs === qs && "bg-accent/10")}>
              <Link
                href={hrefFor(v.qs)}
                role="menuitem"
                onClick={() => setOpen(false)}
                className="min-w-0 flex-1 truncate px-2.5 py-2 text-sm hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {v.name}
              </Link>
              <button
                type="button"
                aria-label={`Delete view ${v.name}`}
                onClick={() => write(removeView(views, v.id))}
                className="mr-1 rounded-full p-1.5 text-muted hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <X size={13} aria-hidden="true" />
              </button>
            </div>
          ))}

          {canSave && !naming && (
            <button
              type="button"
              onClick={() => { setName(suggestName(chips.map((c) => c.label))); setNaming(true); }}
              disabled={views.length >= MAX_VIEWS}
              className="mt-1 w-full rounded-xl border border-dashed border-border/60 px-2.5 py-2 text-left text-sm text-accent hover:border-accent/50 disabled:opacity-50"
            >
              {views.length >= MAX_VIEWS ? `Limit of ${MAX_VIEWS} views — delete one first` : "+ Save current filters"}
            </button>
          )}
          {canSave && naming && (
            <form onSubmit={save} className="mt-1 flex gap-2">
              <input
                autoFocus
                value={name}
                maxLength={MAX_NAME}
                onChange={(e) => setName(e.target.value)}
                aria-label="View name"
                className="h-9 min-w-0 flex-1 rounded-full border border-border/60 bg-foreground/[0.03] px-3 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              />
              <button type="submit" className="h-9 rounded-full bg-accent px-3.5 text-sm font-semibold text-black hover:brightness-110">Save</button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
