-- Move citext out of `public`, where 0001 created it.
--
-- Supabase's linter flags extensions in `public`; its own (pgcrypto, uuid-ossp,
-- pg_stat_statements) live in `extensions`, and 0014 put pg_trgm there too.
-- citext was the last one out of place.
--
-- This one is not like pg_trgm, which nothing depended on. citext is the type
-- of profiles.username, it backs that column's unique index, and it is the
-- argument type of get_public_collection — the public API behind /u/<username>.
-- Columns, indexes and function signatures all reference the type by OID, so
-- they follow it across schemas untouched.
--
-- The real question was name resolution at query time. The `postgres` role has
-- `extensions` on its search_path, but anon, authenticated and service_role do
-- not — and those are the roles PostgREST actually runs as. If anything on
-- those paths had to resolve the bare name `citext`, it would break for
-- visitors and not for us.
--
-- Tested on a copy with real data before and after the move, through PostgREST
-- as both anon and service_role: filtering profiles by username, the same
-- filter in a different case (which is the entire reason the column is citext),
-- and the get_public_collection RPC. Five of five before, five of five after.
--
-- Idempotent: a fresh database runs 0001, which creates citext in public, then
-- arrives here and moves it. An existing database where it has already moved
-- does nothing.

do $$
begin
  if exists (
    select 1
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'citext' and n.nspname = 'public'
  ) then
    execute 'alter extension citext set schema extensions';
  end if;
end
$$;

-- PostgREST caches the schema, including argument types for exposed functions.
notify pgrst, 'reload schema';
