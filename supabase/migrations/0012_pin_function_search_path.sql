-- Pin search_path on the three functions that still resolve names at call time.
--
-- Without a pinned search_path a function resolves unqualified names against
-- whatever the caller has set, so a caller who puts their own schema first can
-- decide which table the body actually touches. handle_new_user already pins
-- this (0002); these three were missed, and Supabase's linter flags each one.
--
-- These are SECURITY INVOKER, so they run with the caller's own privileges and
-- the exposure is far smaller than it would be for a definer function — this is
-- consistency and hardening, not an open door.
--
-- They take `''` rather than `public`, which is the stricter form: every name
-- in all three bodies is already schema-qualified (public.card_prices,
-- public.cards, public.holding_grade_key), and the rest are pg_catalog builtins
-- (now, to_char, trim, coalesce, greatest) which resolve regardless of
-- search_path. So nothing in them depends on resolution, and if someone later
-- adds an unqualified reference it fails loudly at once instead of quietly
-- resolving to whatever happens to be first.
--
-- Signatures are spelled out because ALTER FUNCTION needs them to pick an
-- overload, even where only one exists today.

alter function public.set_updated_at() set search_path = '';

alter function public.holding_grade_key(p_condition text, p_company text, p_grade numeric)
  set search_path = '';

alter function public.holding_value_cents(
  p_card_id uuid, p_condition text, p_company text, p_grade numeric, p_quantity integer
) set search_path = '';
