import type { NextConfig } from "next";

type Redirects = Awaited<ReturnType<NonNullable<NextConfig["redirects"]>>>;

const nextConfig: NextConfig = {
  images: {
    // Card images are self-hosted in Supabase Storage (and historically arbitrary
    // external URLs). CardThumb renders with `unoptimized`, but allow both hosts.
    remotePatterns: [
      { protocol: "https", hostname: "**" },
      { protocol: "http", hostname: "127.0.0.1", port: "54321" }, // local Supabase Storage
    ],
    // Next 16 refuses to optimize images served from a local IP — an SSRF guard
    // that returns 400 no matter how remotePatterns is written, which is why
    // every local Supabase Storage thumb failed in dev. Enabled for dev only:
    // in production these come from hosted Supabase over https, so turning it on
    // there would widen SSRF reach for nothing.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
  },
  // The sitemap is force-dynamic (see app/sitemap.ts — the service-role env it
  // needs isn't there during the build), and Next answers dynamic routes with
  // `private, no-cache, no-store, max-age=0, must-revalidate`. So every crawler
  // hit re-rendered and re-sent it: x-vercel-cache was MISS on every request
  // while robots.txt, which is static, was HIT.
  //
  // The body only changes when cards do, and the data behind it is already
  // cached for a day, so the response can sit on the CDN for a day too.
  // stale-while-revalidate keeps the once-a-day cold rebuild (~5.5s) off the
  // critical path: the CDN serves the previous copy while it refreshes.
  async headers() {
    return [
      {
        source: "/sitemap.xml",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, s-maxage=86400, stale-while-revalidate=604800",
          },
        ],
      },
    ];
  },

  async redirects() {
    const redirects: Redirects = [
      { source: "/hierarchy", destination: "/mj-hierarchy", permanent: true },
      // Mamba Origins moved from its old catalog-key URL; the slug stays "kobe-hierarchy".
      { source: "/kobe-hierarchy", destination: "/mamba-origins", permanent: true },
    ];

    // www → apex. Both hostnames served 200 with identical content, so search
    // engines crawled the site twice; canonicals pointed at the apex but a
    // redirect is the unambiguous signal. Derived from NEXT_PUBLIC_SITE_URL rather
    // than hardcoded so local dev and *.vercel.app previews never match, and so a
    // missing env var disables the rule instead of redirecting to a wrong domain.
    // The `/` before each `:path*` is required — without it the path is treated as
    // a literal string and the rule can loop (see the redirects docs).
    const site = process.env.NEXT_PUBLIC_SITE_URL;
    if (site) {
      const apex = new URL(site).host.replace(/^www\./, "");
      redirects.push({
        source: "/:path*",
        // No loop: after the redirect the host is the apex, so this stops matching.
        has: [{ type: "host", value: `www.${apex}` }],
        destination: `https://${apex}/:path*`,
        permanent: true,
      });
    }
    return redirects;
  },
};

export default nextConfig;
