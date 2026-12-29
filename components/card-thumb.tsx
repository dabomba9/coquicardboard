"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { playSelect } from "@/lib/sfx";
import { variantUrlFor } from "@/lib/thumbs";
import { cn, TIER_COLORS } from "@/lib/utils";
import type { CardWithSet } from "@/lib/types";

type ThumbCard = Pick<CardWithSet, "name" | "card_number" | "year" | "tier_id"> & {
  image_url?: string | null;
  sets?: { name: string } | null;
};

// Deterministic per-card foil variation (CSS vars consumed by .foil when present),
// so every card's holographic sweep differs in phase/speed/angle/tint instead of
// shimmering in lockstep. Seeded from the card → SSR-stable, no hydration mismatch.
function foilVars(seed: string): React.CSSProperties {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) { h ^= seed.charCodeAt(i); h = Math.imul(h, 16777619); }
  const r = (shift: number) => ((h >>> shift) & 0xff) / 255; // 0..1 from a byte slice
  return {
    ["--foil-delay" as string]: `-${(r(0) * 6).toFixed(2)}s`,
    ["--foil-dur" as string]: `${(4.5 + r(8) * 3).toFixed(2)}s`,
    ["--foil-angle" as string]: `${Math.round(95 + r(16) * 55)}deg`,
    ["--foil-hue" as string]: `${Math.round(r(24) * 70)}deg`,
  } as React.CSSProperties;
}

// Renders the card's external image when available; falls back to a styled,
// tier-colored placeholder (year/set/number) if absent or if the URL fails.
// `placeholderArt` (a local asset path) puts legend art behind that placeholder —
// used where a card has no verified image and a wrong one would be worse than none.
export function CardThumb({
  card,
  className,
  placeholderArt,
  priority,
  optimize = false,
  full = false,
}: {
  card: ThumbCard;
  className?: string;
  placeholderArt?: string | null;
  // Set on the first tile(s) of a grid only: the leading card image is the LCP element, so it
  // loads eagerly with fetchpriority=high (Lighthouse asks for the hint on the request itself;
  // a bare <link rel=preload> doesn't carry it).
  priority?: boolean;
  // Resize the remote card image through Next's optimizer. Opt-in per page: the
  // homepage's few dozen thumbs were 350–750KB eBay photos shown ~90px wide, but
  // the catalogs would push ~25k distinct images through Vercel's monthly quota.
  optimize?: boolean;
  // Large detail views: load the 900px version instead of the 400px grid thumbnail.
  full?: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [thumbFailed, setThumbFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);
  // An image that finished before hydration never fires React's onLoad.
  useEffect(() => {
    if (imgRef.current?.complete) setLoaded(true);
  }, []);
  const c = TIER_COLORS[card.tier_id] ?? TIER_COLORS[4];
  const showImage = card.image_url && !failed;
  // Grids load the 400px thumb, detail views the 900px mid size; either falls back to the original.
  const thumb = optimize || thumbFailed ? null : variantUrlFor(card.image_url, full ? "mid" : "thumb");
  const src = thumb ?? card.image_url;

  return (
    <div
      onMouseEnter={() => playSelect()}
      style={foilVars(`${card.name}${card.card_number ?? ""}`)}
      className={cn(
        "relative flex aspect-[5/7] flex-col justify-between overflow-hidden rounded-md border border-border/50",
        !showImage && "p-3",
        showImage ? "bg-card" : c.bg,
        className
      )}
    >
      {showImage ? (
        <>
          {/* Shimmer sits underneath until the image has loaded. The image itself is never
              hidden: an opacity-0 start made it invisible until React hydrated, which
              delayed Largest Contentful Paint by seconds on phones. */}
          {!loaded && <span className="skeleton absolute inset-0" aria-hidden="true" />}
          <Image
            ref={imgRef}
            src={src!}
            alt={card.name}
            fill
            sizes="(max-width: 768px) 25vw, 12vw"
            className="object-cover transition-transform duration-300 group-hover:scale-[1.05]"
            unoptimized={!optimize}
            fetchPriority={priority ? "high" : undefined}
            loading={priority ? "eager" : undefined}
            onLoad={() => setLoaded(true)}
            onError={() => (thumb ? setThumbFailed(true) : setFailed(true))}
          />
        </>
      ) : (
        <>
          {placeholderArt && (
            <>
              {/* No mix-blend-luminosity here: that takes its hue from the backdrop,
                  and the vaults hardcode tier_id 4, so every sprite came out a flat
                  green ghost against the tier-4 background. Plain opacity keeps each
                  legend in its own team colors. Optimized (not `unoptimized` like the
                  remote card images) since this is a local asset — Next serves it as
                  a ~26KB webp instead of shipping Clemente's 875KB png. */}
              <Image
                src={placeholderArt}
                alt=""
                fill
                sizes="(max-width: 768px) 25vw, 12vw"
                className="pointer-events-none object-contain object-center p-4 opacity-80"
                aria-hidden="true"
                fetchPriority={priority ? "high" : undefined}
                loading={priority ? "eager" : undefined}
              />
              {/* scrim so the card name stays readable over the art */}
              <span
                className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-gradient-to-t from-black/70 to-transparent"
                aria-hidden="true"
              />
            </>
          )}
          <div className={cn("relative font-sans text-[9px] uppercase tracking-wide", c.text)}>
            {card.year ?? ""}
          </div>
          <div className="relative space-y-0.5">
            <div className={cn("line-clamp-3 text-xs font-medium leading-tight", placeholderArt && "text-white")}>
              {card.name}
            </div>
            {card.sets?.name && (
              <div className={cn("text-[10px]", placeholderArt ? "text-white/70" : "text-muted")}>{card.sets.name}</div>
            )}
            {card.card_number && (
              <div className={cn("font-data text-xs", placeholderArt ? "text-white/70" : "text-muted")}>
                #{card.card_number}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
