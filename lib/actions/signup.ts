"use server";

import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";

const emailSchema = z.string().email().max(320).trim().toLowerCase();

export type SignupState = { error?: string; ok?: boolean } | null;

export async function subscribeEmail(_prev: SignupState, formData: FormData): Promise<SignupState> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return { error: "Please enter a valid email address." };

  const { error } = await createAdminClient()
    .from("email_signups")
    .insert({ email: parsed.data, source: "footer" });

  if (error) {
    if (error.code === "23505") return { ok: true }; // already subscribed — treat as success
    return { error: "Something went wrong. Please try again." };
  }
  return { ok: true };
}
