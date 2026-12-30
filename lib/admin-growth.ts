import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSignups } from "@/lib/admin-users";
import { summarizeGrowth, type GrowthSummary } from "@/lib/growth";

// Signups (accounts + newsletter) and activation for /admin/analytics. Service-role reads:
// only call after isAdmin() has passed.
export async function getGrowth(days: number): Promise<GrowthSummary> {
  const db = createAdminClient();
  const [users, newsletter] = await Promise.all([
    getSignups(),
    (async () => {
      const rows: { created_at: string; source: string }[] = [];
      for (let from = 0; ; from += 1000) {
        const { data, error } = await db.from("email_signups").select("created_at, source").range(from, from + 999);
        if (error) throw new Error(error.message);
        rows.push(...((data as { created_at: string; source: string }[]) ?? []));
        if ((data?.length ?? 0) < 1000) break;
      }
      return rows;
    })(),
  ]);
  return summarizeGrowth(users, newsletter, days);
}
