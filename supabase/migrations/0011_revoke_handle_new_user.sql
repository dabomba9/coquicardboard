-- Take handle_new_user() off the public API surface.
--
-- It lives in `public`, which PostgREST exposes, so anon and authenticated
-- could both reach it as an RPC. It is SECURITY DEFINER and inserts into
-- public.profiles, so it runs with the owner's rights rather than the caller's.
-- Supabase's linter flags it twice, once for each role.
--
-- In practice a `returns trigger` function cannot be invoked directly —
-- Postgres refuses with "trigger functions can only be called as triggers" —
-- so this is defence in depth rather than a hole being closed. But nothing
-- should be able to call it, that refusal is Postgres's choice and not ours,
-- and a future edit that changed the return type would quietly open it.
--
-- Revoking EXECUTE does NOT stop the trigger. Postgres checks EXECUTE when the
-- trigger is CREATED, not each time it fires; firing runs with the privileges
-- of the function, which is the point of SECURITY DEFINER. The accompanying
-- change was tested by creating a user and confirming the profile row still
-- appears.
--
-- get_public_collection() is deliberately left callable: it is the public
-- collection API behind /u/<username>, so being reachable without signing in is
-- its purpose, not a mistake.

revoke all on function public.handle_new_user() from public;
revoke all on function public.handle_new_user() from anon;
revoke all on function public.handle_new_user() from authenticated;
