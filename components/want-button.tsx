"use client";

import { useTransition } from "react";
import { addToWantList, removeFromWantList } from "@/lib/actions/holdings";
import { Button } from "@/components/ui/primitives";

export function WantButton({ cardId, wanted, compact = false }: { cardId: string; wanted: boolean; compact?: boolean }) {
  const [pending, start] = useTransition();
  return (
    <Button
      variant="secondary"
      size={compact ? "sm" : "md"}
      disabled={pending}
      onClick={() => start(() => (wanted ? removeFromWantList(cardId) : addToWantList(cardId)))}
    >
      {compact ? (wanted ? "Wanted ✓" : "Want") : wanted ? "On want list ✓" : "Add to want list"}
    </Button>
  );
}
