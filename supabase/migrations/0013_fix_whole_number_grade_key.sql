-- A whole-number grade produced a key with a trailing dot, so graded holdings
-- were valued at the raw price.
--
--   to_char(10, 'FM999990.9') => '10.'
--
-- FM strips the padding but the format still carries a decimal point, and with
-- nothing after it the point survives. So the key came out "PSA10." while
-- card_prices stores "PSA10", the lookup in holding_value_cents missed, and it
-- fell through to the raw price. Measured on a real card: PSA10 $189.99, raw
-- $9.99, value returned $9.99 — nineteen times low. Half grades were fine,
-- because "9.5" leaves a digit after the point.
--
-- The app already gets this right. lib/portfolio.ts, lib/analytics.ts and
-- lib/utils.ts each build `${company}${grade}` from a JS number, which yields
-- PSA10 and BGS9.5. So SQL was the odd one out, and this aligns it with the
-- three callers rather than the other way round.
--
-- Nothing had to be backfilled: holdings is empty in both databases, so no
-- stored value was ever computed from the broken key. Doing this now costs
-- nothing; after people log graded cards it would have meant reconciling rows.
--
-- The attributes below are restated deliberately. CREATE OR REPLACE FUNCTION
-- replaces every property it does not mention with the default, so omitting
-- `set search_path` here would silently undo 0012 and reopen the linter
-- warning it closed.

-- This function and lib/utils.ts holdingGradeKey must produce identical keys,
-- and nothing can enforce that across the two runtimes, so
-- tests/grade-key.test.ts pins the format both sides have to match. If you
-- change the shape here, change it there, and the test should fail first.

create or replace function public.holding_grade_key(
  p_condition text, p_company text, p_grade numeric
)
returns text
language sql
immutable
set search_path = ''
as $$
  select case
    when p_condition = 'graded' and p_company is not null and p_grade is not null
      -- rtrim drops the trailing point left by a whole number; "9.5" is untouched.
      then p_company || rtrim(trim(to_char(p_grade, 'FM999990.9')), '.')
    else 'raw'
  end;
$$;
