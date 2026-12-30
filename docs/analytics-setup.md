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
