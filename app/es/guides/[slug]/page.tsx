import Link from "next/link";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getGuideEs } from "@/lib/i18n";
import { getHierarchyCatalog } from "@/lib/queries";
import { CardThumb } from "@/components/card-thumb";
import { legendArtForCatalog } from "@/lib/legends";
import { catalogMeta } from "@/lib/catalogs";
import { JsonLd } from "@/components/json-ld";
import { articleJsonLd } from "@/lib/structured-data";

// Same reason as the English guides: the card block reads the catalog at request time.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const g = getGuideEs(slug);
  if (!g) return {};
  return {
    title: g.title,
    description: g.excerpt,
    alternates: { canonical: `/es/guides/${slug}`, languages: { en: `/guides/${slug}`, es: `/es/guides/${slug}`, "x-default": `/guides/${slug}` } },
    openGraph: { title: `${g.title} · Coqui Cardboard`, description: g.excerpt, url: `/es/guides/${slug}`, type: "article", publishedTime: g.date, locale: "es" },
  };
}

export default async function GuideEsPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = getGuideEs(slug);
  if (!guide) notFound();

  const list = guide.cardList;
  let listed: { id: string; slug: string; name: string; tier_id: number | null; image_url: string | null }[] = [];
  if (list) {
    const cards = await getHierarchyCatalog(list.catalog);
    const bySlug = new Map(cards.map((c) => [c.slug, c]));
    listed = list.slugs ? list.slugs.map((s) => bySlug.get(s)).filter((c): c is NonNullable<typeof c> => !!c) : cards.filter((c) => list.tier == null || c.tier_id === list.tier);
  }
  const explore = catalogMeta(list?.catalog) ?? catalogMeta("mj-hierarchy")!;

  return (
    <article lang="es" className="mx-auto max-w-2xl px-4 py-10">
      <JsonLd data={{ ...articleJsonLd({ title: guide.title, description: guide.excerpt, slug: guide.slug, date: guide.date }), inLanguage: "es", url: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/es/guides/${guide.slug}` }} />
      <Link href="/es/guides" className="text-sm text-muted hover:text-foreground">← Guías</Link>
      <h1 className="mt-4 font-display text-2xl tracking-tight">{guide.title}</h1>
      <div className="mt-1 text-sm text-muted">
        {new Date(guide.date).toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}
      </div>
      <div className="mt-6 space-y-4 text-[15px] leading-relaxed">
        {guide.body.map((p, i) =>
          p.startsWith("## ") ? (
            <h2 key={i} className="!mt-8 font-display text-lg tracking-tight">{p.slice(3)}</h2>
          ) : (
            <p key={i}>{p}</p>
          )
        )}
      </div>
      {list && listed.length > 0 && (
        <section className="mt-10">
          <h2 className="border-b border-border/50 pb-2 font-sans text-sm uppercase tracking-wide">
            {list.heading}
            <span className="ml-2 font-data text-muted">{listed.length}</span>
          </h2>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {listed.map((c) => (
              <Link key={c.id} href={`/cards/${c.slug}`} className="group">
                <CardThumb card={c as never} placeholderArt={legendArtForCatalog(list.catalog)} className="transition-transform group-hover:-translate-y-1" />
                <div className="mt-1 line-clamp-2 text-xs leading-tight text-muted group-hover:text-foreground">{c.name}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
      <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6 text-sm">
        <Link href={explore.href} className="text-accent hover:underline">Explorar {explore.label} (en inglés) →</Link>
        <Link href={`/guides/${guide.slug}`} className="text-muted hover:underline">Read in English</Link>
      </div>
    </article>
  );
}
