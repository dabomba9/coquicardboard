import { createClient } from "@/lib/supabase/server";

// The slice of the signed-in user that page views need. Views take this as a
// prop instead of reading the session themselves, so the same view renders both
// the live page (user from cookies) and the CDN-cached anonymous copy (null).
export type ViewUser = { email: string | null } | null;

export async function getViewUser(): Promise<ViewUser> {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user ? { email: user.email ?? null } : null;
}
