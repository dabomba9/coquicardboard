"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Sits above the footer on every page, and remembers which page you were on.
export function FeedbackPrompt() {
  const path = usePathname();
  if (path === "/feedback" || path.startsWith("/admin")) return null;
  return (
    <div className="mb-8 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border/50 bg-foreground/[0.03] p-4 text-sm">
      <span>Something missing or ranked wrong?</span>
      <Link href={`/feedback?from=${encodeURIComponent(path)}`} rel="nofollow" className="rounded-full border border-border px-4 py-1.5 font-medium hover:text-accent">
        Send feedback
      </Link>
    </div>
  );
}
