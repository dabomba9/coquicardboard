"use client";

import { useSyncExternalStore } from "react";
import { IGNORE_KEY } from "@/components/analytics";

const CHANGED = "cc-ignore-change";
const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGED, cb);
  window.addEventListener("storage", cb);
  return () => { window.removeEventListener(CHANGED, cb); window.removeEventListener("storage", cb); };
};
const read = () => localStorage.getItem(IGNORE_KEY) === "1";

/** Stops Google Analytics counting this browser. Takes effect on the next page load. */
export function IgnoreDevice() {
  const ignored = useSyncExternalStore(subscribe, read, () => false);
  return (
    <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-foreground/[0.03] p-4 text-sm">
      <input
        type="checkbox"
        className="mt-0.5 h-4 w-4 accent-[var(--accent)]"
        checked={ignored}
        onChange={(e) => {
          if (e.target.checked) localStorage.setItem(IGNORE_KEY, "1");
          else localStorage.removeItem(IGNORE_KEY);
          window.dispatchEvent(new Event(CHANGED));
        }}
      />
      <span>
        <strong className="font-semibold">Don&apos;t count my visits from this browser</strong>
        <span className="block text-muted">Turn it on once on each phone and computer you use. It starts with the next page you open and doesn&apos;t remove past visits.</span>
      </span>
    </label>
  );
}
