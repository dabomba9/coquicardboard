"use client";

import { useMemo, useState } from "react";
import { toast } from "sonner";
import { badgeImageUrl, embedSnippets } from "@/lib/badge";

type Option = { catalog: string; label: string; owned: number; total: number };

/** Preview of the progress badge with copy-paste code for HTML, BBCode (forums) and Markdown. */
export function BadgeEmbed({ site, username, options }: { site: string; username: string; options: Option[] }) {
  const [catalog, setCatalog] = useState(options[0]?.catalog ?? "");
  const current = options.find((o) => o.catalog === catalog) ?? options[0];
  const snippets = useMemo(() => embedSnippets(site, username, current?.catalog, current?.label ?? ""), [site, username, current]);
  if (!current) return null;

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(`${what} copied`);
    } catch {
      toast.error("Couldn't copy. Select the text and copy it instead.");
    }
  };

  const rows: { key: keyof typeof snippets; label: string }[] = [
    { key: "html", label: "HTML" },
    { key: "bbcode", label: "Forum (BBCode)" },
    { key: "markdown", label: "Markdown" },
  ];

  return (
    <details className="mt-8 rounded-lg border border-border p-4">
      <summary className="cursor-pointer font-sans text-xs uppercase tracking-wide text-muted">Share a progress badge</summary>
      <p className="mt-3 text-sm text-muted">Paste this into a forum signature, blog or README. It links back here and updates as the collection grows.</p>
      {options.length > 1 && (
        <label className="mt-3 flex items-center gap-2 text-sm">
          <span className="text-muted">Catalog</span>
          <select value={catalog} onChange={(e) => setCatalog(e.target.value)} className="rounded border border-border bg-background px-2 py-1 text-sm">
            {options.map((o) => <option key={o.catalog} value={o.catalog}>{o.label} ({o.owned}/{o.total})</option>)}
          </select>
        </label>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element -- a 480×96 generated PNG, shown as-is */}
      <img src={badgeImageUrl("", username, current.catalog)} alt={`${current.label} progress badge`} width={480} height={96} className="mt-3 max-w-full" />
      <div className="mt-3 space-y-2">
        {rows.map((r) => (
          <div key={r.key} className="flex items-start gap-2">
            <span className="mt-1.5 w-28 shrink-0 text-xs text-muted">{r.label}</span>
            <code className="min-w-0 flex-1 break-all rounded bg-surface px-2 py-1 text-[11px]">{snippets[r.key]}</code>
            <button type="button" onClick={() => copy(snippets[r.key], r.label)} className="shrink-0 rounded border border-border px-2 py-1 text-xs hover:border-accent hover:text-accent">Copy</button>
          </div>
        ))}
      </div>
    </details>
  );
}
