import Link from "next/link";
import type { Metadata } from "next";
import { ImportCollection } from "@/components/import-collection";

export const metadata: Metadata = { title: "Import or export your collection", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function ImportPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <Link href="/collection" className="text-sm text-muted hover:text-foreground">← Collection</Link>
      <h1 className="mt-3 font-display text-lg uppercase tracking-tight">Import or export your collection</h1>
      <p className="mt-2 text-sm text-muted">
        Bring a spreadsheet you already keep into your collection, or take a copy of what you have here.
      </p>
      <div className="mt-4">
        <a href="/api/export/collection" download className="pixel-btn pixel-btn--secondary inline-flex h-9 items-center border border-border/60 px-4 text-sm font-medium">
          Export my collection (CSV)
        </a>
        <p className="mt-2 text-xs text-muted">One line per copy, with the card, grade, quantity, price paid, date and notes. It opens in Excel, Numbers and Google Sheets, and you can import it back.</p>
      </div>
      <h2 className="mt-8 font-display text-sm uppercase tracking-tight">Import</h2>
      <div className="mt-3">
        <ImportCollection />
      </div>
    </div>
  );
}
