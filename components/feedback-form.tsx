"use client";

import { useActionState, useEffect } from "react";
import { trackEvent } from "@/components/analytics";
import { Button, Input, Label, Panel } from "@/components/ui/primitives";
import { submitFeedback, type FeedbackState } from "@/lib/actions/feedback";
import { MAX_MESSAGE } from "@/lib/feedback";

export function FeedbackForm({ signedIn, page }: { signedIn: boolean; page: string | null }) {
  const [state, action, pending] = useActionState<FeedbackState, FormData>(submitFeedback, null);

  useEffect(() => { if (state?.sent) trackEvent("feedback_sent"); }, [state]);

  if (state?.sent) {
    return <Panel className="mt-6 p-6"><p className="text-sm">Got it. Thank you for helping make this better.</p></Panel>;
  }
  if (state?.checkEmail) {
    return (
      <Panel className="mt-6 p-6">
        <p className="text-sm">
          Almost done. Check <span className="font-medium">{state.checkEmail}</span> and open the sign-in link in this
          browser. Your comment is saved and sends as soon as you do.
        </p>
      </Panel>
    );
  }

  return (
    <Panel className="mt-6 p-6">
      <form action={action} className="space-y-4">
        <input type="hidden" name="page" value={page ?? ""} />
        <input type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" />
        <div>
          <Label htmlFor="message">What&apos;s missing or wrong?</Label>
          <textarea
            id="message"
            name="message"
            required
            rows={6}
            maxLength={MAX_MESSAGE}
            defaultValue={state?.message}
            placeholder="A card we left out, a wrong picture, a ranking you disagree with…"
            className="w-full rounded-lg border border-border/60 bg-foreground/[0.03] p-3 text-sm text-foreground transition-colors placeholder:text-muted hover:border-border focus:border-border focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
        </div>
        {!signedIn && (
          <div>
            <Label htmlFor="email">Your email</Label>
            <Input id="email" name="email" type="email" required placeholder="you@example.com" defaultValue={state?.email} />
            <p className="mt-1 text-xs text-muted">We&apos;ll send a sign-in link. It creates your free account if you don&apos;t have one.</p>
          </div>
        )}
        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        <Button type="submit" disabled={pending} className="w-full">
          {pending ? "Sending…" : signedIn ? "Send feedback" : "Sign in and send"}
        </Button>
      </form>
    </Panel>
  );
}
