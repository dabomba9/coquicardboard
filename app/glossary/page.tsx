import Link from "next/link";
import type { Metadata } from "next";
import { Panel } from "@/components/ui/primitives";
import { JsonLd } from "@/components/json-ld";
import { definedTermSetJsonLd } from "@/lib/structured-data";
import { sortedTerms } from "@/lib/glossary";

const DESCRIPTION =
  "Plain-English definitions of trading card terms: rookie cards, parallels, inserts, refractors, serial numbering, short prints, autographs, grading and more.";

export const metadata: Metadata = {
  title: "Trading Card Glossary",
  description: DESCRIPTION,
  alternates: { canonical: "/glossary" },
  openGraph: { title: "Trading Card Glossary · Coqui Cardboard", description: DESCRIPTION, url: "/glossary", type: "website" },
};

export default function GlossaryIndex() {
  const terms = sortedTerms();
  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <JsonLd
        data={definedTermSetJsonLd({
          name: "Trading Card Glossary",
          description: DESCRIPTION,
          terms: terms.map((t) => ({ name: t.term, path: `/glossary/${t.slug}` })),
        })}
      />
      <h1 className="font-display text-lg uppercase tracking-tight">Trading card glossary</h1>
      <p className="mt-2 text-sm text-muted">
        What the words on a card, a checklist or a listing actually mean. Examples come from the cards tracked here.
      </p>
      <ul className="mt-6 space-y-3">
        {terms.map((t) => (
          <li key={t.slug}>
            <Link href={`/glossary/${t.slug}`} className="group block">
              <Panel className="p-5 transition-transform group-hover:-translate-y-0.5">
                <h2 className="text-lg font-semibold group-hover:text-accent">{t.question}</h2>
                <p className="mt-1 text-sm text-muted">{t.short}</p>
              </Panel>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
