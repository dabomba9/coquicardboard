"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";

function siteUrl() {
  return process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
}

export async function sendMagicLink(_prev: unknown, formData: FormData) {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Enter an email address." };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${siteUrl()}/callback` },
  });
  if (error) return { error: error.message };
  return { ok: true, email };
}

// The login page only renders the Google button when the provider is actually
// enabled, but it can be turned off in the Supabase dashboard between that check
// and the click. This used to `return` on error, so the form posted and the page
// came back unchanged: no redirect, no message, nothing to tell the user the
// button was dead. Whatever goes wrong now says so.
// Both params exist to satisfy the useActionState signature; this action takes
// no input of its own.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export async function signInWithGoogle(_prev: unknown, _formData: FormData) {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${siteUrl()}/callback` },
  });
  if (error) {
    return { error: "Google sign-in isn't available right now. Use a magic link instead." };
  }
  if (!data.url) {
    return { error: "Google sign-in didn't return a redirect. Use a magic link instead." };
  }
  redirect(data.url);
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}

// Used by the callback route to know where to send the user after login.
export async function defaultPostLoginPath() {
  void headers();
  return "/collection";
}
