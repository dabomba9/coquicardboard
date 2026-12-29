"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { setAlertsEnabled } from "@/lib/actions/alerts";

/** Opt in or out of emails when a want-list card reaches its target price. */
export function AlertsToggle({ initial, email }: { initial: boolean; email: string | null }) {
  const [on, setOn] = useState(initial);
  const [pending, start] = useTransition();
  return (
    <div>
      <label className="flex items-start gap-2 text-sm">
        <input
          type="checkbox"
          className="mt-1"
          checked={on}
          disabled={pending}
          onChange={(e) => {
            const next = e.target.checked;
            setOn(next);
            start(async () => {
              const res = await setAlertsEnabled(next);
              if (res.error) { setOn(!next); toast.error(res.error); }
              else toast.success(next ? "Price emails on" : "Price emails off");
            });
          }}
        />
        <span>
          Email me when a want-list card reaches my max price
          <span className="mt-1 block text-xs text-muted">
            {email ? `Sent to ${email}. ` : ""}Set a max price on a want-list card to be alerted. At most one email a day, and you can unsubscribe from any of them.
          </span>
        </span>
      </label>
    </div>
  );
}
