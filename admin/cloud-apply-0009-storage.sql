-- Cloud apply, part 2 of 2 — STORAGE POLICIES for the `user-images` bucket.
--
-- Run AFTER part 1, and on its own. If it errors with something like
-- "must be owner of table objects", the hosted project doesn't let the SQL
-- editor touch storage.objects: add the same four rules through
-- Storage -> Policies -> user-images in the dashboard instead.
--
--   SELECT  to public         — anyone can read (matches card-images/vault-images)
--   INSERT/UPDATE/DELETE to authenticated, restricted to that user's own folder:
--     (storage.foldername(name))[1] = auth.uid()::text
--
-- Re-runnable.

drop policy if exists "user-images public read" on storage.objects;
create policy "user-images public read" on storage.objects
  for select using (bucket_id = 'user-images');

drop policy if exists "user-images owner insert" on storage.objects;
create policy "user-images owner insert" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'user-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "user-images owner update" on storage.objects;
create policy "user-images owner update" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'user-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  )
  with check (
    bucket_id = 'user-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "user-images owner delete" on storage.objects;
create policy "user-images owner delete" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'user-images'
    and (storage.foldername(name))[1] = auth.uid()::text
  );
