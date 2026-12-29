import Link from "next/link";
import type { Metadata } from "next";
import { Panel } from "@/components/ui/primitives";
import { spanishGuides } from "@/lib/i18n";

export const metadata: Metadata = {
  title: "Guías",
  description: "Guías de coleccionismo de Coqui Cardboard: niveles, grados y valor.",
  alternates: { canonical: "/es/guides", languages: { en: "/guides", es: "/es/guides", "x-default": "/guides" } },
  openGraph: { title: "Guías · Coqui Cardboard", description: "Guías de coleccionismo: niveles, grados y valor.", url: "/es/guides", type: "website", locale: "es" },
};

export default function GuidesEs() {
  return (
    <div lang="es" className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="font-display text-lg uppercase tracking-tight">Guías</h1>
      <p className="mt-1 text-sm text-muted">Guías de coleccionismo para recorrer la jerarquía. Más guías están disponibles en inglés.</p>
      <div className="mt-6 space-y-3">
        {spanishGuides().map((g) => (
          <Link key={g.slug} href={`/es/guides/${g.slug}`} className="group block">
            <Panel className="p-5 transition-transform group-hover:-translate-y-0.5">
              <div className="text-xs text-muted">{new Date(g.date).toLocaleDateString("es", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })}</div>
              <h2 className="mt-1 text-lg font-semibold group-hover:text-accent">{g.title}</h2>
              <p className="mt-1 text-sm text-muted">{g.excerpt}</p>
            </Panel>
          </Link>
        ))}
      </div>
      <p className="mt-8 text-sm text-muted"><Link href="/guides" className="hover:underline">All guides in English</Link></p>
    </div>
  );
}
