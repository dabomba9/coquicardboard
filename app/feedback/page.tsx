import type { Metadata } from "next";
import { FeedbackForm } from "@/components/feedback-form";
import { cleanPage } from "@/lib/feedback";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Feedback", robots: { index: false, follow: true } };

export default async function FeedbackPage({ searchParams }: { searchParams: Promise<{ from?: string; sent?: string }> }) {
  const { from, sent } = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <h1 className="font-display text-lg uppercase tracking-tight">Feedback</h1>
      <p className="mt-2 text-sm text-muted">Tell us what would make Coqui Cardboard better.</p>
      {sent && <p role="status" className="mt-4 text-sm text-accent">You&apos;re signed in and your feedback was sent. Thank you.</p>}
      <FeedbackForm signedIn={!!user} page={cleanPage(from)} />
    </div>
  );
}
