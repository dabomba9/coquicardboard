import type { SupabaseClient } from "@supabase/supabase-js";
import { r2Configured, uploadToR2 } from "./r2-store";

// The vault pages filter and paginate ~12k rows in memory. Reading them from
// Supabase on every cold server start was most of the project's egress, so the
// nightly cron publishes each vault catalog as one JSON file on R2 (zero egress)
// and the pages read that first.

export const VAULT_COLUMNS = "id, slug, name, card_number, year, image_url, attributes";
const PAGE = 1000;

export function vaultSnapshotPath(catalog: string): string {
  return `catalog/${catalog}.json`;
}

export async function fetchVaultRows(db: SupabaseClient, catalog: string): Promise<unknown[]> {
  const out: unknown[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await db
      .from("cards")
      .select(VAULT_COLUMNS)
      .eq("catalog", catalog)
      .order("rarity_rank")
      .range(from, from + PAGE - 1);
    if (error) throw error;
    const rows = data ?? [];
    out.push(...rows);
    if (rows.length < PAGE) break;
  }
  return out;
}

export async function publishVaultSnapshot(catalog: string, rows: unknown[]): Promise<boolean> {
  if (!r2Configured() || rows.length === 0) return false;
  const url = await uploadToR2(
    vaultSnapshotPath(catalog),
    Buffer.from(JSON.stringify(rows)),
    "application/json"
  );
  return url !== null;
}

// The edge caches everything on this host for 30 days, so the URL carries an hourly
// version: a new snapshot is picked up within the hour and each version is fetched once.
export async function readVaultSnapshot(catalog: string): Promise<unknown[] | null> {
  const base = (process.env.R2_PUBLIC_URL ?? "").replace(/\/$/, "");
  if (!base) return null;
  try {
    const v = Math.floor(Date.now() / 3_600_000);
    const res = await fetch(`${base}/${vaultSnapshotPath(catalog)}?v=${v}`, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const rows = (await res.json()) as unknown;
    // A truncated or empty body must not be cached as the catalog.
    return Array.isArray(rows) && rows.length > 0 ? rows : null;
  } catch {
    return null;
  }
}
