import "server-only";
import { emailConfigured, sendEmail } from "@/lib/email";
import { buildFeedbackEmail } from "@/lib/feedback";
import { createAdminClient } from "@/lib/supabase/admin";

async function notifyAdmins(f: { message: string; page: string | null; from: string }) {
  const admins = (process.env.ADMIN_EMAILS ?? "").split(",").map((e) => e.trim()).filter(Boolean);
  if (!emailConfigured() || !admins.length) return;
  const site = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://coquicardboard.com").replace(/\/$/, "");
  const email = buildFeedbackEmail(f, site);
  await Promise.all(admins.map((to) => sendEmail({ to, ...email })));
}

/** Marks a comment written before sign-in as sent by this account. True if there was one. */
export async function claimFeedback(id: string, user: { id: string; email?: string }): Promise<boolean> {
  const { data } = await createAdminClient()
    .from("feedback")
    .update({ user_id: user.id, sent_at: new Date().toISOString() })
    .eq("id", id)
    .is("sent_at", null)
    .select("message, page");
  const row = data?.[0] as { message: string; page: string | null } | undefined;
  if (!row) return false;
  await notifyAdmins({ ...row, from: user.email ?? "a collector" });
  return true;
}

export { notifyAdmins };
