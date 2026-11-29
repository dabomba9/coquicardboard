"use client";

import { useActionState, useEffect, useRef } from "react";
import { toast } from "sonner";
import { addUserCard, updateUserCard } from "@/lib/actions/checklist";
import { Button, Input, Label } from "@/components/ui/primitives";
import type { ChecklistItem, ChecklistState } from "@/lib/checklist-types";

// Add or correct a row of your own. Only `name` is required — the rest mirrors
// what the seeded cards carry, so your additions read the same as the rest of
// the checklist.

export function ChecklistCardForm({
  mode,
  item,
  onDone,
  onCancel,
}: {
  mode: "add" | "edit";
  item?: ChecklistItem;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState<ChecklistState, FormData>(
    mode === "add" ? addUserCard : updateUserCard,
    null
  );
  const formRef = useRef<HTMLFormElement>(null);
  const handled = useRef<ChecklistState>(null);

  useEffect(() => {
    if (!state || state === handled.current) return;
    handled.current = state;
    if (state.error) {
      toast.error(state.error);
      return;
    }
    if (state.ok) {
      toast.success(mode === "add" ? "Added to your checklist" : "Saved");
      formRef.current?.reset();
      onDone();
    }
  }, [state, mode, onDone]);

  return (
    <form ref={formRef} action={action} className="space-y-3">
      {mode === "edit" && item && <input type="hidden" name="id" value={item.id} />}

      <div>
        <Label htmlFor="cl-name">Card</Label>
        <Input
          id="cl-name"
          name="name"
          required
          maxLength={200}
          defaultValue={item?.name ?? ""}
          placeholder="1997-98 Metal Universe Championship #23 Michael Jordan /100"
        />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div>
          <Label htmlFor="cl-number">Number</Label>
          <Input
            id="cl-number"
            name="card_number"
            maxLength={40}
            defaultValue={item?.cardNumber ?? ""}
            placeholder="23"
          />
        </div>
        <div>
          <Label htmlFor="cl-year">Year</Label>
          <Input
            id="cl-year"
            name="year"
            type="number"
            min={1900}
            max={2100}
            defaultValue={item?.year ?? ""}
            placeholder="1997"
          />
        </div>
        <div>
          <Label htmlFor="cl-run">Print run</Label>
          <Input
            id="cl-run"
            name="print_run"
            type="number"
            min={1}
            defaultValue={item?.printRun ?? ""}
            placeholder="100"
          />
        </div>
        <div>
          <Label htmlFor="cl-value">Value (USD)</Label>
          <Input
            id="cl-value"
            name="value"
            type="number"
            min={0}
            step="0.01"
            defaultValue={
              item?.valueLabel ? item.valueLabel.replace(/[^\d.]/g, "") : ""
            }
            placeholder="150"
          />
        </div>
      </div>

      <div>
        <Label htmlFor="cl-note">Note</Label>
        <Input
          id="cl-note"
          name="note"
          maxLength={500}
          defaultValue={item?.note ?? ""}
          placeholder="What you paid, condition, where you saw one"
        />
      </div>

      <div>
        <Label htmlFor="cl-query">eBay search terms</Label>
        <Input
          id="cl-query"
          name="ebay_query"
          maxLength={200}
          defaultValue={item?.ebayQuery ?? ""}
          placeholder="1997 metal universe championship jordan 23"
        />
      </div>

      {mode === "add" && (
        <label className="flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" name="owned" className="h-4 w-4 accent-accent" />
          I already own this one
        </label>
      )}

      <div className="flex gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : mode === "add" ? "Add card" : "Save"}
        </Button>
        <Button type="button" size="sm" variant="secondary" onClick={onCancel} disabled={pending}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
