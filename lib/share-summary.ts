// What the "Share my progress" image says, derived from the vault's collection facets.
import type { Facet } from "@/lib/vault-filter";

export type ShareBrand = { label: string; owned: number; total: number; pct: number };
export type ShareSummary = { owned: number; total: number; pct: number; pctLabel: string; brands: ShareBrand[] };

/** "<0.1%", "3.4%", "27%" — precision that stays meaningful for tiny and large shares. */
export function pctLabel(owned: number, total: number): string {
  if (total <= 0 || owned <= 0) return "0%";
  const p = (owned / total) * 100;
  if (p < 0.1) return "<0.1%";
  if (p < 10) return `${p.toFixed(1)}%`;
  return `${Math.round(p)}%`;
}

/**
 * `facets[0]` is the overall "Collected" row; the rest are per-manufacturer. The overall
 * owned count can be overridden (the page tracks optimistic adds the facets don't have).
 * Brands the user has no cards in are left out; the rest are biggest-collection first.
 */
export function shareSummary(facets: Facet[], ownedOverride?: number, maxBrands = 4): ShareSummary | null {
  const overall = facets[0];
  if (!overall || overall.total <= 0) return null;
  const owned = ownedOverride ?? overall.owned;
  const brands = facets
    .slice(1)
    .filter((f) => f.owned > 0)
    .sort((a, b) => b.owned - a.owned || a.label.localeCompare(b.label))
    .slice(0, maxBrands)
    .map((f) => ({ label: f.label, owned: f.owned, total: f.total, pct: f.total > 0 ? f.owned / f.total : 0 }));
  return { owned, total: overall.total, pct: owned / overall.total, pctLabel: pctLabel(owned, overall.total), brands };
}
