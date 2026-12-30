-- Visitor feedback. A comment written before signing in is kept with sent_at null and
-- is marked sent when that browser finishes signing in (see app/callback).
-- Service role only: RLS is on with no policies, so no client can read or write it.

create table if not exists public.feedback (
  id         uuid        primary key default gen_random_uuid(),
  user_id    uuid        references auth.users(id) on delete cascade,
  message    text        not null check (char_length(message) between 1 and 2000),
  page       text,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);

create index if not exists feedback_sent_at_idx on public.feedback (sent_at desc);

alter table public.feedback enable row level security;
