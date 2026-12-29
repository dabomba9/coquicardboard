import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { JsonLd } from "@/components/json-ld";
import { definedTermJsonLd } from "@/lib/structured-data";
import { getTerm, relatedTerms } from "@/lib/glossary";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const t = getTerm(slug);
  if (!t) return {};
  return {
    title: t.question,
    description: t.short,
    alternates: { canonical: `/glossary/${slug}` },
    openGraph: { title: `${t.question} · Coqui Cardboard`, description: t.short, url: `/glossary/${slug}`, type: "article" },
  };
}

export default async function GlossaryTermPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const t = getTerm(slug);
  if (!t) notFound();
  const related = relatedTerms(t);

  return (
    <article className="mx-auto max-w-2xl px-4 py-10">
      <JsonLd data={definedTermJsonLd({ name: t.term, description: t.short, path: `/glossary/${t.slug}` })} />
      <Link href="/glossary" className="text-sm text-muted hover:text-foreground">← Glossary</Link>
      <h1 className="mt-4 font-display text-2xl tracking-tight">{t.question}</h1>
      <p className="mt-4 rounded-lg border border-accent/40 bg-accent/10 px-4 py-3 text-[15px] leading-relaxed">{t.short}</p>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed">
        {t.body.map((p, i) => <p key={i}>{p}</p>)}
      </div>
      {t.links && t.links.length > 0 && (
        <section className="mt-8">
          <h2 className="font-display text-sm uppercase tracking-tight">See it on Coqui Cardboard</h2>
          <ul className="mt-3 space-y-1.5 text-sm">
            {t.links.map((l) => (
              <li key={l.href}><Link href={l.href} className="text-accent hover:underline">{l.label}</Link></li>
            ))}
          </ul>
        </section>
      )}
      {related.length > 0 && (
        <section className="mt-8 border-t border-border pt-6">
          <h2 className="font-display text-sm uppercase tracking-tight">Related terms</h2>
          <ul className="mt-3 flex flex-wrap gap-2 text-sm">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={`/glossary/${r.slug}`} className="inline-block rounded-full border border-border px-3 py-1 hover:border-accent hover:text-accent">{r.term}</Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
