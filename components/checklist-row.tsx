"use client";

import { trackEvent } from "@/components/analytics";
import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import confetti from "canvas-confetti";
import { Check, FlipHorizontal2, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { setCardOwned, setUserCardOwned, deleteUserCard } from "@/lib/actions/checklist";
import { ChecklistPhotos } from "@/components/checklist-photos";
import { ChecklistCardForm } from "@/components/checklist-card-form";
import { CardThumb } from "@/components/card-thumb";
import { ebayLinks, NUMBERED_SECTIONS, type ChecklistItem } from "@/lib/checklist-types";
import { outboundRel } from "@/lib/affiliate";
import { EbayLink } from "@/components/ebay-link";
import { playConfirm, playFanfare } from "@/lib/sfx";
import { cn } from "@/lib/utils";

// One checklist row: the thumb, the tick (a `holdings` row for catalog cards,
// the `owned` flag for your own), the imported value + note, the dated listing
// snapshot, always-live eBay searches, and your photos.

export function ChecklistRow({
  item,
  items,
  signedIn,
  userId,
  placeholderArt,
  priority,
}: {
  item: ChecklistItem;
  items: ChecklistItem[];
  signedIn: boolean;
  userId: string | null;
  placeholderArt?: string;
  priority?: boolean;
}) {
  const [owned, setOwned] = useState(item.owned);
  const [showBack, setShowBack] = useState(false);
  const [editing, setEditing] = useState(false);
  const [pending, start] = useTransition();
  const router = useRouter();

  // Same celebration the hierarchy gives a finished tier: a set is a real goal,
  // and the checklist should mark it the way the rest of the app does.
  function celebrate() {
    const meta = NUMBERED_SECTIONS.find((s) => s.key === item.section);
    if (!meta?.total) return false;
    const ownedInSet =
      items.filter((i) => i.section === item.section && i.owned && i.id !== item.id).length + 1;
    if (ownedInSet < meta.total) return false;
    confetti({ particleCount: 140, spread: 75, origin: { y: 0.7 } });
    toast.success(`${meta.title} complete! 🏆`);
    playFanfare();
    return true;
  }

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
      // Unticking can keep a copy that carries your own details, which means the
      // card is still owned — put the box back rather than lying.
      if (res?.note) {
        setOwned(true);
        toast.info(res.note);
        return;
      }
      if (next) trackEvent("add_to_collection");
      if (next && !celebrate()) playConfirm();
      router.refresh();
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

  // What the tile shows: the back when flipped, otherwise the catalog front,
  // falling back to the owner's first photo for cards with no scan.
  const face = showBack && item.backImage
    ? item.backImage
    : item.imageUrl ?? item.photos[0]?.url ?? null;

  const checkboxId = `own-${item.kind}-${item.id}`;
  const pill =
    "rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted transition-colors hover:border-border hover:text-accent";

  if (editing && item.kind === "user") {
    return (
      <li className="rounded-2xl border border-border/50 bg-card p-4">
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
        "group relative rounded-2xl border border-border/50 bg-card p-3 transition-colors",
        owned ? "border-accent/40" : "hover:border-border"
      )}
    >
      <div className="flex gap-3">
        {/* Thumb — the same tile the catalogs use, sized for a list row.
            The flip button and the owned badge are SIBLINGS of the Link, never
            children: a <button> inside an <a> is invalid and browsers mangle it
            (the same trap vault-explorer documents). */}
        <div className="relative w-20 shrink-0 sm:w-24">
          {item.slug ? (
            <Link href={`/cards/${item.slug}`} className="block">
              <CardThumb
                card={{
                  name: item.shortName,
                  card_number: item.cardNumber,
                  year: item.year,
                  tier_id: 4,
                  image_url: face,
                  sets: null,
                }}
                placeholderArt={placeholderArt}
                priority={priority}
                className="transition-transform group-hover:-translate-y-0.5"
              />
            </Link>
          ) : (
            <CardThumb
              card={{
                name: item.shortName,
                card_number: item.cardNumber,
                year: item.year,
                tier_id: 4,
                image_url: face,
                sets: null,
              }}
              placeholderArt={placeholderArt}
            />
          )}
          {owned && (
            <span className="pointer-events-none absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--gold)] text-black">
              <Check size={12} />
            </span>
          )}
          {item.backImage && (
            <button
              type="button"
              onClick={() => setShowBack((b) => !b)}
              aria-pressed={showBack}
              aria-label={showBack ? `Show the front of ${item.label}` : `Show the back of ${item.label}`}
              title={showBack ? "Show front" : "Show back"}
              className={cn(
                "absolute bottom-1 left-1 flex h-6 items-center gap-1 rounded-full border px-1.5",
                "text-[9px] uppercase tracking-wide backdrop-blur transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                showBack
                  ? "border-accent/50 bg-accent/20 text-accent"
                  : "border-border/60 bg-background/85 text-muted hover:text-accent"
              )}
            >
              <FlipHorizontal2 size={11} />
              {showBack ? "Back" : "Front"}
            </button>
          )}
        </div>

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
                <span className="rounded-full border border-[var(--gold)]/40 bg-[var(--gold)]/10 px-2 py-0.5 text-[10px] text-[var(--gold)]">
                  {item.warn}
                </span>
              )}
              {item.auction && (
                <span className="rounded-full border border-accent/40 bg-accent/10 px-2 py-0.5 text-[10px] text-accent">
                  Auction in snapshot
                </span>
              )}
              {item.listings.length > 0 && (
                <span className="rounded-full border border-border/60 px-2 py-0.5 text-[10px] text-muted">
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
                  <EbayLink href={l.url} cardSlug={item.slug ?? "custom"} linkKind="listing" rel={outboundRel} className="text-accent hover:underline">
                    eBay listing
                  </EbayLink>
                  : {l.text}
                </li>
              ))}
            </ul>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            {ebayLinks(item.ebayQuery, item.slug ?? undefined).map((l) => (
              <EbayLink key={l.label} href={l.url} cardSlug={item.slug ?? "custom"} linkKind="checklist" rel={outboundRel} className={pill}>
                {l.label} ↗
              </EbayLink>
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

        <div className="flex shrink-0 flex-col items-center gap-2">
          {/* A real checkbox (keyboard + screen readers) wearing the site's pill.
              On a checklist this is the primary action, so it stays visible and
              labelled rather than hiding behind hover like the catalog's "+". */}
          <label className="cursor-pointer">
            <input
              id={checkboxId}
              type="checkbox"
              checked={owned}
              onChange={toggle}
              disabled={pending}
              className="peer sr-only"
            />
            <span
              className={cn(
                "flex items-center gap-1 rounded-full border px-2.5 py-1 text-[10px] uppercase tracking-wide transition-colors",
                "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-disabled:opacity-50",
                owned
                  ? "border-[var(--gold)]/50 bg-[var(--gold)]/15 text-[var(--gold)]"
                  : "border-border/60 text-muted hover:border-accent hover:text-accent"
              )}
            >
              <Check size={11} className={owned ? "" : "opacity-40"} />
              {owned ? "Owned" : "Own it"}
            </span>
          </label>
          {item.kind === "user" && (
            <>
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
            </>
          )}
        </div>
      </div>
    </li>
  );
}
