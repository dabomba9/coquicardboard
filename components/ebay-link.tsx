"use client";

import { trackEvent } from "./analytics";

/** Outbound eBay link that fires a GA4 event on click. Drop-in for <a> tags. */
export function EbayLink({
  href,
  rel,
  className,
  cardSlug,
  linkKind,
  children,
}: {
  href: string;
  rel: string;
  className?: string;
  cardSlug: string;
  linkKind: "find" | "sold";
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel={rel}
      className={className}
      onClick={() => trackEvent("ebay_click", { card_slug: cardSlug, link_kind: linkKind })}
    >
      {children}
    </a>
  );
}
