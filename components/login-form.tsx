"use client";

import { useActionState } from "react";
import { sendMagicLink, signInWithGoogle } from "@/lib/actions/auth";
import { Button, Input, Label, Panel } from "@/components/ui/primitives";

type MagicLinkState = null | { error?: string; ok?: boolean; email?: string };
type GoogleState = null | { error?: string };

export function LoginForm({ googleEnabled }: { googleEnabled: boolean }) {
  const [state, action, pending] = useActionState(sendMagicLink, null as MagicLinkState);
  const [googleState, googleAction, googlePending] = useActionState(
    signInWithGoogle,
    null as GoogleState
  );

  return (
    <Panel className="mt-6 p-6">
      {state?.ok ? (
        <p className="text-sm">
          Check <span className="font-medium">{state.email}</span> for a magic link to sign in.
        </p>
      ) : (
        <form action={action} className="space-y-4">
          <div>
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" required placeholder="you@example.com" />
          </div>
          {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
          <Button type="submit" disabled={pending} className="w-full">
            {pending ? "Sending…" : "Email me a magic link"}
          </Button>
        </form>
      )}

      {/* Only shown when Supabase reports the provider as enabled — see
          lib/auth-providers.ts. The divider goes with it, so a disabled
          provider leaves no stray "or" hanging under the form. */}
      {googleEnabled && (
        <>
          <div className="my-4 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" /> or <span className="h-px flex-1 bg-border" />
          </div>

          <form action={googleAction}>
            {googleState?.error && (
              <p className="mb-2 text-sm text-red-400">{googleState.error}</p>
            )}
            <Button type="submit" variant="secondary" className="w-full" disabled={googlePending}>
              {googlePending ? "Redirecting…" : "Continue with Google"}
            </Button>
          </form>
        </>
      )}
    </Panel>
  );
}
