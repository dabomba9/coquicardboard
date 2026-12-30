# Admin analytics: one-time setup

The `/admin/analytics` page (admins only, same `ADMIN_EMAILS` allowlist as the other admin pages)
reads Google Analytics 4 through the Data API. It is free. It needs a read-only service account:

1. **Google Cloud** (console.cloud.google.com): create or pick a project.
   - APIs & Services → Library → enable **Google Analytics Data API**.
   - IAM & Admin → Service Accounts → create one (no roles needed) → Keys → Add key → JSON.
     Keep the downloaded file private; never commit it.
2. **Google Analytics** (analytics.google.com), signed in as the owner of the Coqui Cardboard property
   (measurement ID `G-BCE0D60Z4M`): Admin → Property access management → add the service account's
   email (`...@...iam.gserviceaccount.com`) with the **Viewer** role.
3. Find the numeric **Property ID**: Admin → Property settings.
4. Set two env vars, in `.env.local` for local and in Vercel for production:
   - `GA_PROPERTY_ID` = the numeric id
   - `GA_SERVICE_ACCOUNT_JSON` = the contents of the key file (raw JSON, or base64 of it)
5. Redeploy / restart, then open `/admin/analytics` while signed in as an admin.

Nothing is stored in Supabase; each page view calls the GA Data API (5 reports in one batch).

## Alternative: your own Google login (what is actually used)

If Analytics refuses the service-account email ("doesn't match a Google Account"), authorize with
your own login instead: create a Desktop OAuth client in Google Cloud, save its JSON to
`~/.coqui-secrets/ga-oauth-client.json`, run `npx tsx admin/ga-authorize.ts`, and approve the
read-only Analytics consent. It writes `GA_OAUTH_CLIENT_ID`, `GA_OAUTH_CLIENT_SECRET` and
`GA_OAUTH_REFRESH_TOKEN` to `.env.local`; copy the same three into Vercel. The OAuth login takes
priority over the service account when both are set.

## Google search terms (Search Console)

1. In the Google Cloud project, enable the **Google Search Console API**.
2. Run `npx tsx admin/ga-authorize.ts` and approve both read-only permissions.
3. Copy the new `GA_OAUTH_REFRESH_TOKEN` from `.env.local` into Vercel, then redeploy.
