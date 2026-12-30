"use client";

import { trackEvent } from "@/components/analytics";
import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Plus } from "lucide-react";
import { quickAddOwned } from "@/lib/actions/holdings";
import { playConfirm, playError } from "@/lib/sfx";
import { pixelBurstFrom } from "@/lib/pixel-burst";
import { Button } from "@/components/ui/primitives";

/** Adds one raw copy of a card to the signed-in user's collection (idempotent-ish
 *  quick-add). Doubles as "Add another copy" via the label prop. */
export function AddToCollectionButton({
  cardId,
  label = "Add to collection",
  variant = "primary",
  size = "md",
}: {
  cardId: string;
  label?: string;
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      variant={variant}
      size={size}
      disabled={pending}
      onClick={(e) => {
        const btn = e.currentTarget;
        start(async () => {
          const res = await quickAddOwned(cardId);
          if (res?.error) { playError(); toast.error(res.error); return; }
          toast.success("Added to your collection");
          trackEvent("add_to_collection");
          playConfirm();
          pixelBurstFrom(btn);
          router.refresh();
        });
      }}
    >
      <Plus size={size === "sm" ? 14 : 16} /> {label}
    </Button>
  );
}
