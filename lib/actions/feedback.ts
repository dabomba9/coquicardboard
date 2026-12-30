"use server";

import { cookies } from "next/headers";
import { z } from "zod";
import { DAILY_LIMIT, FEEDBACK_COOKIE, PENDING_HOURLY_LIMIT, cleanMessage, cleanPage } from "@/lib/feedback";
import { notifyAdmins } from "@/lib/feedback-store";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export type FeedbackState = { error?: string; sent?: boolean; checkEmail?: string; message?: string; email?: string } | null;

const FAILED = "Something went wrong. Please try again.";
const hoursAgo = (h: number) => new Date(Date.now() - h * 3_600_000).toISOString();

export async function submitFeedback(_prev: FeedbackState, formData: FormData): Promise<FeedbackState> {
  // Hidden field real people never see; bots fill it in.
  if (formData.get("website")) return { sent: true };

  const typed = { message: String(formData.get("message") ?? ""), email: String(formData.get("email") ?? "") };
  const parsed = cleanMessage(typed.message);
  if (!parsed.ok) return { ...typed, error: parsed.error };
  const page = cleanPage(formData.get("page"));

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const db = createAdminClient();

  if (user) {
    const { count } = await db.from("feedback").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("sent_at", hoursAgo(24));
    if ((count ?? 0) >= DAILY_LIMIT) return { ...typed, error: "That's a lot for one day. Please try again tomorrow." };
    const { error } = await db.from("feedback").insert({ user_id: user.id, message: parsed.message, page, sent_at: new Date().toISOString() });
    if (error) return { ...typed, error: FAILED };
    await notifyAdmins({ message: parsed.message, page, from: user.email ?? "a collector" });
    return { sent: true };
  }

  const email = z.string().trim().toLowerCase().email().max(320).safeParse(typed.email);
  if (!email.success) return { ...typed, error: "Enter your email so we can sign you in." };

  // Unfinished comments are only kept for a month.
  await db.from("feedback").delete().is("sent_at", null).lt("created_at", hoursAgo(24 * 30));
  const { count } = await db.from("feedback").select("id", { count: "exact", head: true }).is("sent_at", null).gte("created_at", hoursAgo(1));
  if ((count ?? 0) >= PENDING_HOURLY_LIMIT) return { ...typed, error: "We're getting a lot of these right now. Please try again in an hour." };

  const { data: row, error } = await db.from("feedback").insert({ message: parsed.message, page }).select("id").single();
  if (error || !row) return { ...typed, error: FAILED };

  const { error: otpError } = await supabase.auth.signInWithOtp({
    email: email.data,
    options: { emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/callback` },
  });
  if (otpError) {
    await db.from("feedback").delete().eq("id", row.id);
    return { ...typed, error: "We couldn't send the sign-in email. Please try again in a few minutes." };
  }

  (await cookies()).set(FEEDBACK_COOKIE, row.id as string, { path: "/", maxAge: 7 * 86_400, sameSite: "lax", httpOnly: true, secure: process.env.NODE_ENV === "production" });
  return { checkEmail: email.data };
}
