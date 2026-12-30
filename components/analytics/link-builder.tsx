"use client";

import { useState } from "react";
import { toast } from "sonner";

// Makes a link that shows up under its own name in "Where visitors come from".
export function LinkBuilder() {
  const [path, setPath] = useState("/");
  const [source, setSource] = useState("instagram");
  const clean = source.trim().toLowerCase().replace(/[^a-z0-9._-]+/g, "-");
  const url = `https://coquicardboard.com${path.startsWith("/") ? path : `/${path}`}${clean ? `?utm_source=${clean}&utm_medium=post` : ""}`;
  const field = "mt-1 h-9 w-full rounded-lg border border-border bg-transparent px-3 text-sm";
  return (
    <section className="rounded-lg border border-border bg-foreground/[0.03] p-4">
      <h2 className="font-display text-sm uppercase tracking-tight">Tagged link maker</h2>
      <p className="mt-1 text-sm text-muted">Use one of these when you post, so you can tell which post brought visitors.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-xs text-muted">Page<input className={field} value={path} onChange={(e) => setPath(e.target.value)} /></label>
        <label className="text-xs text-muted">Where you&apos;ll post it<input className={field} value={source} onChange={(e) => setSource(e.target.value)} /></label>
      </div>
      <code className="mt-3 block break-all rounded-lg bg-foreground/[0.05] p-2 text-xs">{url}</code>
      <button type="button" className="mt-2 rounded-full border border-border px-3 py-1 text-sm hover:text-accent" onClick={() => navigator.clipboard.writeText(url).then(() => toast.success("Link copied"), () => toast.error("Couldn't copy"))}>
        Copy link
      </button>
    </section>
  );
}
