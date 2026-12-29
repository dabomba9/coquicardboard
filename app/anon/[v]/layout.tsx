// Everything under /anon is a CDN-cached copy of a public page, filled in on first
// request. An empty generateStaticParams keeps the build from prerendering any of
// it (the build has no database access), while still allowing on-demand caching.
export function generateStaticParams() {
  return [];
}

export default function AnonLayout({ children }: { children: React.ReactNode }) {
  return children;
}
