"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Phone-only action bar that slides in once the page's main actions (the element
 * with id `targetId`) have scrolled off the top, so Add / Want / eBay stay one tap
 * away on a long card page. It sits just above the mobile bottom nav and is hidden
 * from `lg` up, where that nav (and the cramped layout) doesn't exist.
 */
export function StickyActionBar({ targetId, children }: { targetId: string; children: React.ReactNode }) {
  const [visible, setVisible] = useState(false);
  const [offset, setOffset] = useState(0);

  useEffect(() => {
    const target = document.getElementById(targetId);
    if (!target) return;
    const io = new IntersectionObserver(
      ([e]) => setVisible(!e.isIntersecting && e.boundingClientRect.top < 0),
      { threshold: 0 }
    );
    io.observe(target);

    // Sit on top of the bottom nav whatever its height is (safe-area inset included).
    const nav = document.getElementById("mobile-bottom-nav");
    const measure = () => setOffset(nav?.offsetHeight ?? 0);
    measure();
    const ro = nav ? new ResizeObserver(measure) : null;
    if (nav) ro?.observe(nav);
    return () => { io.disconnect(); ro?.disconnect(); };
  }, [targetId]);

  return (
    <div
      role="region"
      aria-label="Card actions"
      // inert while hidden so keyboard/screen-reader users don't tab into a bar they can't see.
      inert={!visible}
      style={{ bottom: offset }}
      className={cn(
        "fixed inset-x-0 z-20 border-t border-border/40 bg-background/85 px-3 py-2 backdrop-blur-xl transition-transform duration-200 lg:hidden",
        visible ? "translate-y-0" : "translate-y-[200%]"
      )}
    >
      <div className="mx-auto flex max-w-4xl items-center gap-2 overflow-x-auto">{children}</div>
    </div>
  );
}
