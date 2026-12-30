"use client";

import { trackEvent } from "@/components/analytics";
import { useState } from "react";
import { toast } from "sonner";
import { Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/primitives";

/** Native share where supported, else copy the page URL to the clipboard. */
export function ShareButton({ title }: { title: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    // Tagged so visits that arrive from a shared link show up as such in Analytics.
    const tagged = new URL(window.location.href);
    tagged.searchParams.set("utm_source", "share");
    tagged.searchParams.set("utm_medium", "social");
    const url = tagged.toString();
    trackEvent("share");
    if (navigator.share) {
      try { await navigator.share({ title, url }); return; } catch { /* cancelled */ return; }
    }
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      toast.success("Link copied");
      setTimeout(() => setCopied(false), 1500);
    } catch {
      toast.error("Couldn't copy the link");
    }
  }

  return (
    <Button variant="secondary" onClick={share} aria-label="Share this card">
      {copied ? <Check size={16} /> : <Share2 size={16} />} Share
    </Button>
  );
}
