import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminNav } from "@/components/admin-nav";
import { isAdmin } from "@/lib/admin";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Feedback · Admin", robots: { index: false, follow: false } };

type Row = { id: string; user_id: string | null; message: string; page: string | null; sent_at: string };

export default async function AdminFeedbackPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!isAdmin(user?.email)) notFound();

  const db = createAdminClient();
  const [{ data, error }, waiting] = await Promise.all([
    db.from("feedback").select("id, user_id, message, page, sent_at").not("sent_at", "is", null).order("sent_at", { ascending: false }).limit(200),
    db.from("feedback").select("id", { count: "exact", head: true }).is("sent_at", null),
  ]);
  if (error) throw new Error(error.message);
  const rows = (data ?? []) as Row[];

  const emails = new Map<string, string>();
  await Promise.all(
    [...new Set(rows.flatMap((r) => (r.user_id ? [r.user_id] : [])))].map(async (id) => {
      const { data: found } = await db.auth.admin.getUserById(id);
      if (found.user?.email) emails.set(id, found.user.email);
    })
  );

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <AdminNav current="/admin/feedback" />
      <h1 className="font-display text-lg uppercase tracking-tight">Feedback</h1>
      <p className="mt-1 text-sm text-muted">
        {rows.length} sent · {waiting.count ?? 0} written but not sent (no sign-in yet, last 30 days)
      </p>
      {rows.length === 0 && <p className="mt-6 text-sm text-muted">Nothing yet.</p>}
      <ul className="mt-6 space-y-3">
        {rows.map((r) => (
          <li key={r.id} className="rounded-lg border border-border/50 p-4">
            <div className="flex flex-wrap justify-between gap-2 text-xs text-muted">
              <span>
                {(r.user_id && emails.get(r.user_id)) || "—"}
                {r.page && <> · <Link href={r.page} className="text-accent hover:underline">{r.page}</Link></>}
              </span>
              <span>{new Date(r.sent_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Puerto_Rico" })}</span>
            </div>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm">{r.message}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
