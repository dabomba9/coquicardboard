"use client";

import { trackEvent } from "@/components/analytics";
import { useActionState, useEffect } from "react";
import { subscribeEmail, type SignupState } from "@/lib/actions/signup";

export function EmailSignup() {
  const [state, action, pending] = useActionState<SignupState, FormData>(subscribeEmail, null);

  useEffect(() => { if (state?.ok) trackEvent("newsletter_signup"); }, [state]);

  if (state?.ok) {
    return <p className="mt-4 text-sm text-accent">You&apos;re on the list — we&apos;ll let you know when new cards or catalogs drop.</p>;
  }

  return (
    <form action={action} className="mt-4">
      <p className="mb-2 text-sm text-muted">Get notified when new cards or catalogs are added.</p>
      <div className="flex gap-2">
        <input
          name="email"
          type="email"
          required
          placeholder="your@email.com"
          className="h-9 min-w-0 flex-1 rounded-full border border-border/60 bg-foreground/[0.03] px-3.5 text-sm text-foreground placeholder:text-muted transition-colors hover:border-border focus:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        <button
          type="submit"
          disabled={pending}
          className="h-9 shrink-0 rounded-full bg-accent px-4 text-sm font-medium text-black transition-opacity hover:opacity-90 disabled:opacity-50"
        >
          {pending ? "…" : "Subscribe"}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-muted">Unsubscribe any time.</p>
      {state?.error && <p className="mt-1.5 text-xs text-destructive">{state.error}</p>}
    </form>
  );
}
