"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { setCardOwned, setUserCardOwned, deleteUserCard } from "@/lib/actions/checklist";
import { ChecklistPhotos } from "@/components/checklist-photos";
import { ChecklistCardForm } from "@/components/checklist-card-form";
import { ebayLinks, type ChecklistItem } from "@/lib/checklist-types";
import { outboundRel } from "@/lib/affiliate";
import { cn } from "@/lib/utils";

// One checklist row: the tick (a `holdings` row for catalog cards, the `owned`
// flag for the owner's own), the artifact's value + note, the dated listing
// snapshot, always-live eBay searches, and the owner's photos.

export function ChecklistRow({
  item,
  signedIn,
  userId,
}: {
  item: ChecklistItem;
  signedIn: boolean;
  userId: string | null;
}) {
  const [owned, setOwned] = useState(item.owned);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  function toggle() {
    if (!signedIn) {
      router.push("/login");
      return;
    }
    const next = !owned;
    setOwned(next); // optimistic
    start(async () => {
      const res =
        item.kind === "catalog"
          ? await setCardOwned(item.id, next)
          : await setUserCardOwned(item.id, next);
      if (res?.error) {
        setOwned(!next);
        toast.error(res.error);
        return;
      }
      // Unticking can keep a copy that carries the owner's own details, which
      // means the card is still owned — put the box back rather than lying.
      if (res?.note) {
        setOwned(true);
        toast.info(res.note);
      }
    });
  }

  function remove() {
    start(async () => {
      const res = await deleteUserCard(item.id);
      if (res?.error) {
        toast.error(res.error);
        return;
      }
      toast.success("Removed from your checklist");
      router.refresh();
    });
  }

  const checkboxId = `own-${item.kind}-${item.id}`;

  if (editing && item.kind === "user") {
    return (
      <li className="rounded-xl border border-border/50 bg-card p-3">
        <ChecklistCardForm
          mode="edit"
          item={item}
          onDone={() => {
            setEditing(false);
            router.refresh();
          }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li
      className={cn(
        "rounded-xl border border-border/50 bg-card p-3 transition-opacity",
        owned && "opacity-60"
      )}
    >
      <div className="flex gap-3">
        <input
          id={checkboxId}
          type="checkbox"
          checked={owned}
          onChange={toggle}
          disabled={pending}
          aria-label={`Own ${item.name}`}
          className="mt-0.5 h-5 w-5 shrink-0 accent-accent"
        />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
            <label
              htmlFor={checkboxId}
              className={cn(
                "cursor-pointer font-data text-sm text-foreground",
                owned && "line-through"
              )}
            >
              {item.label}
            </label>
            <span className="font-num text-xs">
              {item.livePriceLabel ? (
                <span className="text-foreground">
                  {item.livePriceLabel}
                  <span className="text-muted"> eBay raw</span>
                </span>
              ) : item.valueLabel ? (
                <span className="text-foreground">
                  {item.valueLabel}
                  <span className="text-muted">{item.valueSuffix}</span>
                </span>
              ) : (
                <span className="text-muted">No data</span>
              )}
            </span>
          </div>

          {item.slug ? (
            <Link
              href={`/cards/${item.slug}`}
              className="mt-0.5 block truncate text-[11px] text-muted hover:text-foreground"
            >
              {item.name}
            </Link>
          ) : (
            <p className="mt-0.5 truncate text-[11px] text-muted">{item.name}</p>
          )}

          {item.note && <p className="mt-1 text-[11px] text-muted">{item.note}</p>}

          {(item.warn || item.auction || item.listings.length > 0) && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {item.warn && (
                <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-700 dark:text-amber-300">
                  {item.warn}
                </span>
              )}
              {item.auction && (
                <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-700 dark:text-emerald-300">
                  Auction in snapshot
                </span>
              )}
              {item.listings.length > 0 && (
                <span className="rounded-full bg-foreground/5 px-2 py-0.5 text-[10px] text-muted">
                  {item.listings.length} listing{item.listings.length === 1 ? "" : "s"} on{" "}
                  {item.snapshot ?? "the snapshot date"}
                </span>
              )}
            </div>
          )}

          {item.listings.length > 0 && (
            <ul className="mt-1.5 space-y-0.5">
              {item.listings.map((l) => (
                <li key={l.url} className="text-[11px] text-muted">
                  <a
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-accent hover:underline"
                  >
                    eBay listing
                  </a>
                  : {l.text}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
            <span>eBay:</span>
            {ebayLinks(item.ebayQuery, item.slug ?? undefined).map((l, i) => (
              <span key={l.label}>
                {i > 0 && <span className="mr-2 text-border">·</span>}
                <a
                  href={l.url}
                  target="_blank"
                  rel={outboundRel}
                  className="text-accent hover:underline"
                >
                  {l.label}
                </a>
              </span>
            ))}
          </div>

          {signedIn && userId && (
            <ChecklistPhotos
              cardId={item.kind === "catalog" ? item.id : null}
              userCardId={item.kind === "user" ? item.id : null}
              userId={userId}
              photos={item.photos}
              label={item.label}
            />
          )}
        </div>

        {item.kind === "user" && (
          <div className="flex shrink-0 flex-col gap-1">
            <button
              type="button"
              onClick={() => setEditing(true)}
              aria-label={`Edit ${item.name}`}
              className="rounded-md p-1 text-muted transition-colors hover:text-foreground"
            >
              <Pencil size={13} />
            </button>
            <button
              type="button"
              onClick={remove}
              disabled={pending}
              aria-label={`Delete ${item.name}`}
              className="rounded-md p-1 text-muted transition-colors hover:text-red-500 disabled:opacity-50"
            >
              <Trash2 size={13} />
            </button>
          </div>
        )}
      </div>
    </li>
  );
}
