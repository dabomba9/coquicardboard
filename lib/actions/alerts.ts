"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

export type AlertState = { error?: string; ok?: boolean; enabled?: boolean };

/** Turns want-list price emails on or off for the signed-in user. RLS scopes the row to them. */
export async function setAlertsEnabled(enabled: boolean): Promise<AlertState> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { error: "Not signed in." };
  const { error } = await supabase
    .from("alert_settings")
    .upsert({ user_id: user.id, enabled, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
  if (error) return { error: "Couldn't save that. Please try again." };
  revalidatePath("/settings");
  return { ok: true, enabled };
}
