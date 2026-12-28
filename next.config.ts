import type { NextConfig } from "next";

type Redirects = Awaited<ReturnType<NonNullable<NextConfig["redirects"]>>>;

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          // Deliberately no script-src/style-src: Next inline scripts and GA need a nonce setup first.
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'" },
        ],
      },
    ];
  },
  images: {
    // Card images live on Cloudflare R2 (migrated from Supabase Storage).
    // R2_PUBLIC_URL drives both the app and this allowlist — set it to the custom
    // domain once images.coquicardboard.com is wired up and this updates automatically.
    remotePatterns: (() => {
      const r2Url = process.env.R2_PUBLIC_URL ?? "";
      const r2Host = r2Url ? new URL(r2Url).hostname : "pub-0e9207ea608f449a92daef9de965e2dd.r2.dev";
      return [
        { protocol: "https" as const, hostname: r2Host },
        { protocol: "http" as const, hostname: "127.0.0.1", port: "54321" }, // local Supabase Storage (dev only)
      ];
    })(),
    // Next 16 refuses to optimize images served from a local IP — an SSRF guard
    // that returns 400 no matter how remotePatterns is written, which is why
    // every local Supabase Storage thumb failed in dev. Enabled for dev only:
    // in production these come from R2 over https, so turning it on there would
    // widen SSRF reach for nothing.
    dangerouslyAllowLocalIP: process.env.NODE_ENV !== "production",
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
