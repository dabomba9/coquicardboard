"use client";

import { ViewTransition } from "react";
import { usePathname } from "next/navigation";

/**
 * Wraps page content so navigating to a different path plays a pixel-wipe view transition
 * (the new page is revealed over the old; see `.pixel-in` in globals.css). Keyed by pathname,
 * not the full URL, so filter/sort/page changes inside a vault don't re-mount or animate.
 */
export function PageTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <ViewTransition key={pathname} enter="pixel-in" exit="pixel-out" default="none">
      {children}
    </ViewTransition>
  );
}
