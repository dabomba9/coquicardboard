"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Panel } from "@/components/ui/primitives";
import { commitImport, previewImport, type Preview, type PreviewRow, type PreviewStatus } from "@/lib/actions/import";
import { MAX_IMPORT_BYTES } from "@/lib/import-limits";
import { templateCsv } from "@/lib/holdings-csv";

const STATUS: Record<PreviewStatus, { label: string; cls: string }> = {
  ready: { label: "Ready", cls: "text-accent" },
  duplicate: { label: "Already owned", cls: "text-muted" },
  ambiguous: { label: "Pick one", cls: "text-amber-400" },
  not_found: { label: "Not found", cls: "text-red-400" },
  error: { label: "Can't read", cls: "text-red-400" },
};

function downloadTemplate() {
  const url = URL.createObjectURL(new Blob([templateCsv()], { type: "text/csv;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "coqui-cardboard-import-template.csv";
  a.click();
  URL.revokeObjectURL(url);
}

function Row({ r }: { r: PreviewRow }) {
  const s = STATUS[r.status];
  return (
    <li className="border-b border-border/40 py-2 text-sm last:border-0">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
        <span className="font-data text-xs text-muted">line {r.line}</span>
        <span className={`font-sans text-[11px] uppercase tracking-wide ${s.cls}`}>{s.label}</span>
        <span className="min-w-0 flex-1 truncate">{r.card?.name ?? r.label}</span>
      </div>
      {r.card && r.label && r.card.name !== r.label && <div className="text-xs text-muted">from “{r.label}”</div>}
      {r.message && <div className="text-xs text-muted">{r.message}</div>}
      {r.options && (
        <ul className="mt-1 list-disc pl-5 text-xs text-muted">
          {r.options.map((o) => <li key={o.slug}>{o.name} <span className="font-data">({o.slug})</span></li>)}
        </ul>
      )}
      {r.warnings.map((w, i) => <div key={i} className="text-xs text-amber-400">{w}</div>)}
    </li>
  );
}

export function ImportCollection() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);
  const [fileName, setFileName] = useState("");
  const [done, setDone] = useState<{ added: number; skipped: number } | null>(null);
  const [pending, start] = useTransition();

  const reset = () => { setPreview(null); setFileName(""); setDone(null); if (fileRef.current) fileRef.current.value = ""; };

  const onFile = (file: File | undefined) => {
    setDone(null);
    setPreview(null);
    if (!file) return;
    setFileName(file.name);
    if (file.size > MAX_IMPORT_BYTES) { setPreview({ ok: false, error: "That file is too large. Split it into files of under about 2,000 rows." }); return; }
    start(async () => {
      const text = await file.text();
      setPreview(await previewImport(text));
    });
  };

  const ready = preview?.ok ? preview.rows.filter((r) => r.status === "ready") : [];
  const attention = preview?.ok ? preview.rows.filter((r) => r.status !== "ready") : [];

  const doImport = () => {
    start(async () => {
      const res = await commitImport(ready.flatMap((r) => (r.holding ? [r.holding] : [])));
      if (res.ok) { setDone({ added: res.added, skipped: res.skipped }); setPreview(null); toast.success(`${res.added} cop${res.added === 1 ? "y" : "ies"} added`); }
      else toast.error(res.error);
    });
  };

  return (
    <div className="space-y-6">
      <Panel className="p-5">
        <h2 className="text-base font-semibold">1. Choose a CSV file</h2>
        <p className="mt-1 text-sm text-muted">
          Use a file exported from Coqui Cardboard, or your own spreadsheet saved as CSV. Each row needs either the <code>card_slug</code>, or the
          <code> year</code> and <code>card_number</code> (add the set, player or variant to tell similar cards apart). Optional columns: grading company,
          grade (or “PSA 10”), cert number, quantity, purchase price, acquired date, for trade, notes.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <input ref={fileRef} type="file" accept=".csv,text/csv" onChange={(e) => onFile(e.target.files?.[0])} className="text-sm" aria-label="CSV file" />
          <button type="button" onClick={downloadTemplate} className="text-sm text-accent hover:underline">Download a template</button>
        </div>
        <p className="mt-2 text-xs text-muted">Nothing is added until you review the results and confirm. Up to 2,000 rows at a time.</p>
        {pending && !preview && <p className="mt-3 text-sm text-muted" role="status">Reading {fileName || "file"}…</p>}
      </Panel>

      {preview && !preview.ok && (
        <Panel className="border-red-400/50 p-5"><p className="text-sm text-red-400" role="alert">{preview.error}</p></Panel>
      )}

      {preview?.ok && (
        <Panel className="p-5">
          <h2 className="text-base font-semibold">2. Review {fileName}</h2>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 font-data text-sm" aria-label="Summary">
            <span className="text-accent">{preview.counts.ready} ready</span>
            {preview.counts.duplicate > 0 && <span className="text-muted">{preview.counts.duplicate} already owned</span>}
            {preview.counts.ambiguous > 0 && <span className="text-amber-400">{preview.counts.ambiguous} need a choice</span>}
            {preview.counts.not_found > 0 && <span className="text-red-400">{preview.counts.not_found} not found</span>}
            {preview.counts.error > 0 && <span className="text-red-400">{preview.counts.error} can&apos;t be read</span>}
          </div>
          {attention.length > 0 && (
            <>
              <h3 className="mt-4 font-sans text-xs uppercase tracking-wide text-muted">Needs attention ({attention.length}) — these will be skipped</h3>
              <ul className="mt-1 max-h-96 overflow-y-auto">{attention.slice(0, 200).map((r) => <Row key={r.line} r={r} />)}</ul>
              {attention.length > 200 && <p className="text-xs text-muted">…and {attention.length - 200} more.</p>}
              <p className="mt-2 text-xs text-muted">Fix these in your file and import it again: rows you already added are recognized and skipped.</p>
            </>
          )}
          {ready.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-sm text-muted">Show the {ready.length} cards that will be added</summary>
              <ul className="mt-1 max-h-96 overflow-y-auto">{ready.slice(0, 200).map((r) => <Row key={r.line} r={r} />)}</ul>
              {ready.length > 200 && <p className="text-xs text-muted">…and {ready.length - 200} more.</p>}
            </details>
          )}
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button type="button" onClick={doImport} disabled={pending || ready.length === 0} className="pixel-btn inline-flex h-9 items-center px-4 text-sm font-medium disabled:opacity-50">
              {pending ? "Importing…" : `Import ${ready.length} ${ready.length === 1 ? "copy" : "copies"}`}
            </button>
            <button type="button" onClick={reset} disabled={pending} className="text-sm text-muted hover:text-foreground">Cancel</button>
          </div>
        </Panel>
      )}

      {done && (
        <Panel className="border-accent/50 p-5" >
          <p className="text-sm" role="status">
            Added <strong>{done.added}</strong> {done.added === 1 ? "copy" : "copies"}{done.skipped > 0 && <> ({done.skipped} skipped as duplicates)</>}.{" "}
            <Link href="/collection" className="text-accent hover:underline">See your collection</Link>
            {" · "}
            <button type="button" onClick={reset} className="text-accent hover:underline">Import another file</button>
          </p>
        </Panel>
      )}
    </div>
  );
}
