-- Email signup list for site update notifications.
-- Service role only (admin client bypasses RLS); no anon/authenticated policies
-- means no row is readable or writable from the client SDK directly.
create table public.email_signups (
  id         uuid        primary key default gen_random_uuid(),
  email      text        not null unique,
  source     text        not null default 'footer',
  created_at timestamptz not null default now()
);

alter table public.email_signups enable row level security;
