-- Stop the image buckets being enumerable.
--
-- 0009 claimed "listing is not granted, so objects aren't enumerable". That was
-- wrong. Its policy
--     for select using (bucket_id = 'user-images')
-- grants SELECT on storage.objects across the whole bucket to everyone, and the
-- list API is exactly a SELECT on storage.objects. So anyone holding the
-- publishable key — which ships in the browser — could enumerate every file in
-- the bucket. Supabase's own linter flags all three buckets for this.
--
-- The policy was never what made <img src> work. These buckets are public
-- (storage.buckets.public = true), and the public object endpoint
--     /storage/v1/object/public/<bucket>/<path>
-- bypasses RLS entirely. Only the list API and the authenticated object
-- endpoint consult these policies, and nothing in the app uses either: the code
-- builds URLs with getPublicUrl (a pure string operation, no request) and the
-- admin scripts that do list use the service-role key, which bypasses RLS.
--
-- So: card-images and vault-images lose the listing grant outright, and
-- user-images keeps a narrow one scoped to the caller's own folder, matching
-- the insert/update/delete policies already there.
--
-- This does NOT make the objects secret. A public URL still works for anyone
-- holding it; the paths carry a random uuid and can no longer be discovered.
-- Making the photos genuinely private would mean a non-public bucket and signed
-- URLs, which is a larger change — and cheapest to do while the buckets are
-- still empty.

-- card-images: nothing needs to list it; the service role bypasses RLS.
drop policy if exists "card-images public read" on storage.objects;

-- vault-images: same. admin/reconcile-vault-images.ts lists it with the
-- service-role key, so it is unaffected.
drop policy if exists "vault-images public read" on storage.objects;

-- user-images: the owner may list their own folder; nobody else may list at all.
drop policy if exists "user-images public read" on storage.objects;

drop policy if exists "user-images owner select" on storage.objects;
create policy "user-images owner select" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'user-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
