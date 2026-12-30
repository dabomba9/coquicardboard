"use client";

import { useState } from "react";
import { Share2 } from "lucide-react";
import { toast } from "sonner";
import { renderShareImage } from "@/lib/share-image";
import type { ShareSummary } from "@/lib/share-summary";
import { trackEvent } from "@/components/analytics";

/**
 * Turns the signed-in user's progress into a shareable PNG. On phones it opens the share
 * sheet with the image attached; elsewhere it downloads the file. Generated in the browser
 * from numbers already on the page, so nothing about the collection is published.
 */
export function ShareProgressButton({ summary, title }: { summary: ShareSummary; title: string }) {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const h1 = document.querySelector("h1");
      const displayFont = (h1 && getComputedStyle(h1).fontFamily) || "system-ui";
      const blob = await renderShareImage(summary, title, displayFont);
      const file = new File([blob], "my-coqui-cardboard-collection.png", { type: "image/png" });
      const text = `I've collected ${summary.owned.toLocaleString()} of ${summary.total.toLocaleString()} cards on Coqui Cardboard`;
      trackEvent("share_progress", { owned: summary.owned });

      if (navigator.canShare?.({ files: [file] })) {
        try {
          await navigator.share({ files: [file], title, text, url: "https://coquicardboard.com/?utm_source=share&utm_medium=social&utm_campaign=progress" });
        } catch (e) {
          if ((e as Error).name !== "AbortError") throw e; // user closing the sheet is fine
        }
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = file.name;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      toast.success("Image saved — share it anywhere");
    } catch {
      toast.error("Couldn't make the image. Try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={share}
      disabled={busy}
      className="inline-flex h-8 items-center gap-1.5 rounded-full border border-border/60 bg-foreground/[0.03] px-3 text-xs font-medium text-foreground transition-colors hover:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
    >
      <Share2 size={13} aria-hidden="true" />
      {busy ? "Making image…" : "Share my progress"}
    </button>
  );
}
