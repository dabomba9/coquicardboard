import { googleAuthEnabled } from "@/lib/auth-providers";
import { LoginForm } from "@/components/login-form";
import { Coqui } from "@/components/mascot/coqui";

// Server component so the Google button can be decided from what Supabase
// actually accepts, rather than rendered in hope. The interactive part lives in
// LoginForm.
export default async function LoginPage() {
  const googleEnabled = await googleAuthEnabled();

  return (
    <div className="mx-auto max-w-md px-4 py-16">
      <div className="flex flex-col items-center text-center">
        <Coqui pose="wave" size={72} aria-label="Coqui waving" />
        <p className="mt-2 font-sans text-[10px] uppercase tracking-[0.3em] text-accent">▸ Insert Coin</p>
        <h1 className="mt-3 font-display text-lg uppercase tracking-tight">Press Start</h1>
        <p className="mt-2 text-sm text-muted">
          Track your Michael Jordan collection across the hierarchy.
        </p>
      </div>

      <LoginForm googleEnabled={googleEnabled} />
    </div>
  );
}
