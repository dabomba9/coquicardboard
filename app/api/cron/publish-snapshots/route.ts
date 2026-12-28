import { NextResponse, type NextRequest } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { CATALOGS } from "@/lib/catalogs";
import { fetchVaultRows, publishVaultSnapshot } from "@/lib/vault-snapshot";

export const maxDuration = 60;

// Nightly, after the price refresh: publish each vault catalog to R2 so the vault
// pages read it there instead of paging ~12k rows out of Supabase. Closed when
// CRON_SECRET is unset, unlike the price cron.
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const db = createAdminClient();
  const result: Record<string, number | string> = {};
  for (const { slug } of CATALOGS.filter((c) => c.kind === "vault")) {
    try {
      const rows = await fetchVaultRows(db, slug);
      result[slug] = (await publishVaultSnapshot(slug, rows)) ? rows.length : "not published";
    } catch (e) {
      result[slug] = `error: ${(e as Error).message}`;
    }
  }
  return NextResponse.json({ published: result });
}
