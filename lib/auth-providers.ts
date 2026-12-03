/**
 * Which external auth providers this Supabase instance will actually accept.
 *
 * The login page used to render "Continue with Google" unconditionally. In
 * production the provider was disabled, so /auth/v1/authorize answered
 *   400 {"error_code":"validation_failed","msg":"Unsupported provider: provider is not enabled"}
 * and, because the server action swallowed the error, the button did nothing at
 * all — no redirect, no message, no clue.
 *
 * A build-time flag would drift from reality the moment the provider is toggled
 * in the Supabase dashboard, which is exactly where it gets toggled. The
 * settings endpoint is the server's own answer, so it cannot disagree with it.
 *
 * `cacheComponents` is not enabled for this app, so this uses the fetch
 * revalidate model rather than `use cache`.
 */

const PROVIDER_TTL_SECONDS = 300;

type AuthSettings = { external?: Record<string, boolean> };

async function externalProviders(): Promise<Record<string, boolean>> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return {};
  try {
    const res = await fetch(`${url.replace(/\/$/, "")}/auth/v1/settings`, {
      headers: { apikey: key },
      next: { revalidate: PROVIDER_TTL_SECONDS },
    });
    if (!res.ok) return {};
    const json = (await res.json()) as AuthSettings;
    return json.external ?? {};
  } catch {
    // Fail closed: hiding a working button is a smaller harm than showing one
    // that silently does nothing, and magic-link sign-in still covers everyone.
    return {};
  }
}

export async function googleAuthEnabled(): Promise<boolean> {
  return (await externalProviders()).google === true;
}
