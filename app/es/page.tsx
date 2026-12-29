import Link from "next/link";
import type { Metadata } from "next";
import { Layers, Library, Award, TrendingUp, Heart, Share2 } from "lucide-react";
import { Panel, Button } from "@/components/ui/primitives";
import { spanishGuides } from "@/lib/i18n";

// Spanish landing page (phase 1: this page plus a few guides; the card catalogs stay in English).
export const metadata: Metadata = {
  title: "Coqui Cardboard — catálogos y guías para coleccionistas de tarjetas",
  description:
    "Herramientas y guías para coleccionistas de tarjetas deportivas: catálogos completos de Michael Jordan, Kobe Bryant, Roberto Clemente y Harmon Killebrew. Registra tu colección, sigue el valor de mercado y crea tu lista de deseos.",
  alternates: { canonical: "/es", languages: { en: "/", es: "/es", "x-default": "/" } },
  openGraph: {
    title: "Coqui Cardboard — catálogos y guías para coleccionistas de tarjetas",
    description: "Registra tu colección, sigue el valor de mercado y crea tu lista de deseos.",
    url: "/es",
    type: "website",
    locale: "es",
  },
};

const FEATURES = [
  { Icon: Layers, title: "Sigue cada nivel", body: "Marca tus copias con un toque y mira cómo se completa cada nivel." },
  { Icon: Award, title: "Grado y condición", body: "Registra copias sin graduar o graduadas (PSA/BGS/SGC) con su número de certificación." },
  { Icon: TrendingUp, title: "Valor de mercado real", body: "Precios de eBay y su evolución en el tiempo, no suposiciones." },
  { Icon: Heart, title: "Lista de deseos", body: "Prioriza lo que persigues y marca las tarjetas que buscas." },
  { Icon: Share2, title: "Comparte tu colección", body: "Un perfil público muestra lo que tienes y lo que ofreces en intercambio." },
  { Icon: Library, title: "Más de 12,000 tarjetas", body: "Explora el catálogo completo de Michael Jordan." },
];

const CATALOGS = [
  { href: "/mj-hierarchy", label: "Jerarquía de MJ", note: "378 tarjetas en cuatro niveles de rareza" },
  { href: "/vault", label: "Jordan Vault", note: "Todas las tarjetas de Michael Jordan" },
  { href: "/clemente-vault", label: "Clemente Vault", note: "Roberto Clemente, 1955–1973" },
  { href: "/kobe-vault", label: "Kobe Vault", note: "Kobe Bryant" },
  { href: "/killebrew-vault", label: "Killebrew Vault", note: "Harmon Killebrew, 1955–1976" },
];

export default function EsHome() {
  const guides = spanishGuides();
  return (
    <div lang="es" className="mx-auto max-w-5xl px-4 py-12">
      <section className="text-center">
        <h1 className="font-display text-3xl tracking-tight sm:text-4xl">Coqui Cardboard</h1>
        <p className="mx-auto mt-3 max-w-2xl text-muted">
          Registra, gradúa, valora y comparte los catálogos definitivos de tarjetas de Jordan, Bryant, Clemente y Killebrew. Hecho en Puerto Rico 🇵🇷
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href="/vault"><Button>Explorar el Jordan Vault</Button></Link>
          <Link href="/login"><Button variant="secondary">Iniciar sesión</Button></Link>
        </div>
        <p className="mt-3 text-xs text-muted">Los catálogos de tarjetas y la aplicación están en inglés por ahora.</p>
      </section>

      <section className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ Icon, title, body }) => (
          <Panel key={title} className="p-5">
            <Icon size={20} className="text-accent" aria-hidden="true" />
            <h2 className="mt-3 text-base font-semibold">{title}</h2>
            <p className="mt-1 text-sm text-muted">{body}</p>
          </Panel>
        ))}
      </section>

      <section className="mt-12">
        <h2 className="font-display text-lg uppercase tracking-tight">Catálogos</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {CATALOGS.map((c) => (
            <li key={c.href}>
              <Link href={c.href} className="group block">
                <Panel className="p-4 transition-transform group-hover:-translate-y-0.5">
                  <div className="font-semibold group-hover:text-accent">{c.label}</div>
                  <div className="mt-0.5 text-sm text-muted">{c.note} <span className="text-xs">(en inglés)</span></div>
                </Panel>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg uppercase tracking-tight">Guías</h2>
          <Link href="/es/guides" className="text-sm text-accent hover:underline">Ver todas →</Link>
        </div>
        <ul className="mt-4 space-y-3">
          {guides.map((g) => (
            <li key={g.slug}>
              <Link href={`/es/guides/${g.slug}`} className="group block">
                <Panel className="p-5 transition-transform group-hover:-translate-y-0.5">
                  <h3 className="text-lg font-semibold group-hover:text-accent">{g.title}</h3>
                  <p className="mt-1 text-sm text-muted">{g.excerpt}</p>
                </Panel>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="mt-12 text-center text-sm text-muted">
        <Link href="/" className="hover:underline">Read this site in English</Link>
      </p>
    </div>
  );
}
