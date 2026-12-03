-- Index the name prefix search behind "every card in this set".
--
-- A vault card page lists its setmates with
--     name ILIKE '<set name> #%'
-- because vault cards have no set FK to join on: only 596 of 25,212 rows carry
-- a set_id, which is why the code matches on the name in the first place.
--
-- Nothing could serve that. A btree on name cannot answer ILIKE, so every card
-- page ran a sequential scan over the whole table — the plan read 2,320 buffers
-- and discarded 25,211 rows to return one. On a warm local database that is
-- 18 ms and invisible. On the production instance, cold, it was not: the API
-- log caught this query at 10,360 ms and again at 15,489 ms, the second
-- returning a 500. That is a visitor watching a card page time out.
--
-- A GIN trigram index can answer ILIKE, including this left-anchored form.
-- Measured locally on the same data, seq scan -> bitmap heap scan:
--     one-card set   2,320 buffers / 17.8 ms  ->   97 buffers / 0.43 ms
--     166-card set                            ->  300 buffers / 2.3 ms
--     1,170-card set                          ->  417 buffers / 5.1 ms
-- The buffer count is the part that matters in production, where the table is
-- not sitting in cache and every buffer is a read.
--
-- It costs 4.5 MB against an 18 MB table, and writes to cards are rare —
-- seeding and the nightly price refresh, never a visitor.
--
-- The extension goes in `extensions`, with Supabase's own (pg_stat_statements,
-- pgcrypto, uuid-ossp), not in `public` where citext sits and draws a linter
-- warning. gin_trgm_ops is schema-qualified so index creation does not depend
-- on whatever search_path the migration happens to run under.

create extension if not exists pg_trgm with schema extensions;

create index if not exists cards_name_trgm_idx
  on public.cards using gin (name extensions.gin_trgm_ops);
