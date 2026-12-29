// Named filter combinations for a vault ("my 1990s inserts I still need"), kept in the
// browser's localStorage per vault. Pure helpers; the component does the I/O.
import { vaultSearchParams, type VaultParams } from "@/lib/vault-filter";

export type SavedView = { id: string; name: string; qs: string };

export const MAX_VIEWS = 12;
export const MAX_NAME = 40;
export const viewsStorageKey = (basePath: string) => `cc-saved-views:${basePath}`;

/** Query string for the current filters + sort, always from page 1. */
export function viewQuery(p: VaultParams): string {
  return vaultSearchParams({ ...p, page: 1 }).toString();
}

export function parseViews(raw: string | null): SavedView[] {
  if (!raw) return [];
  try {
    const v = JSON.parse(raw);
    if (!Array.isArray(v)) return [];
    return v
      .filter((x): x is SavedView => !!x && typeof x.id === "string" && typeof x.name === "string" && typeof x.qs === "string")
      .slice(0, MAX_VIEWS);
  } catch {
    return [];
  }
}

/** Newest first. Saving the same filters again renames that view instead of duplicating it. */
export function addView(views: SavedView[], name: string, qs: string, id: string): SavedView[] {
  const clean = name.trim().replace(/\s+/g, " ").slice(0, MAX_NAME) || "Saved view";
  const rest = views.filter((v) => v.qs !== qs);
  return [{ id, name: clean, qs }, ...rest].slice(0, MAX_VIEWS);
}

export function removeView(views: SavedView[], id: string): SavedView[] {
  return views.filter((v) => v.id !== id);
}

export function suggestName(labels: string[]): string {
  return labels.length ? labels.join(" · ").slice(0, MAX_NAME) : "Saved view";
}
