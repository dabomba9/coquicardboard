import { vaultCacheSegment } from "@/lib/vault-filter";

// Public pages that have a CDN-cached copy under /anon/<version>/… (see proxy.ts).
// Visitors without a session cookie — shoppers from search, crawlers, link
// previews — get the cached copy; signed-in users keep the live, personalised page.
export const ANON_PREFIX = "/anon/v1";

// Render identically for everyone, so even signed-in users can use the cached copy.
const SHARED = [/^\/$/, /^\/guides$/, /^\/guides\/[^/]+$/, /^\/sets$/, /^\/es$/, /^\/es\/guides$/, /^\/es\/guides\/[^/]+$/, /^\/glossary$/, /^\/glossary\/[^/]+$/];
// Personalised when signed in (owned/want state, admin tools): anonymous visitors only.
const ANON_ONLY = [/^\/cards\/[^/]+$/, /^\/sets\/[^/]+\/[^/]+$/, /^\/(mj-hierarchy|mamba-hierarchy|brady-hierarchy|mamba-origins)$/];
// Vault lists: one cached copy per filter/sort/page combination (never free-text search).
const VAULTS = /^\/(vault|kobe-vault|clemente-vault|killebrew-vault)$/;

export function anonRewritePath(pathname: string, hasSession: boolean, search = ""): string | null {
  const p = pathname.length > 1 ? pathname.replace(/\/$/, "") : pathname;
  if (!hasSession && VAULTS.test(p)) {
    const segment = vaultCacheSegment(search);
    return segment ? `${ANON_PREFIX}${p}/${segment}` : null;
  }
  const hit = SHARED.some((r) => r.test(p)) || (!hasSession && ANON_ONLY.some((r) => r.test(p)));
  if (!hit) return null;
  return p === "/" ? ANON_PREFIX : `${ANON_PREFIX}${p}`;
}

// The cached copies are an implementation detail: never let them be crawled or
// linked at their internal address.
export function anonPublicPath(pathname: string): string | null {
  if (pathname === ANON_PREFIX) return "/";
  return pathname.startsWith(`${ANON_PREFIX}/`) ? pathname.slice(ANON_PREFIX.length) : null;
}
