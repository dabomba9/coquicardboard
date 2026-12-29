-- Email alerts for want-list cards that reach the owner's target price.
--
-- alert_settings: one row per user who opted in (own-row RLS, so the settings toggle can use
--   the normal signed-in client).
-- alert_log: the last price each user was alerted about per card, so the nightly job doesn't
--   repeat itself. Service role only: RLS is on with no policies, so no client can read or write it.

create table if not exists public.alert_settings (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  enabled    boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.alert_settings enable row level security;

drop policy if exists "alert_settings_all_own" on public.alert_settings;
create policy "alert_settings_all_own" on public.alert_settings
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

create table if not exists public.alert_log (
  user_id     uuid not null references auth.users(id) on delete cascade,
  card_id     uuid not null references public.cards(id) on delete cascade,
  price_cents bigint not null,
  sent_at     timestamptz not null default now(),
  primary key (user_id, card_id)
);

alter table public.alert_log enable row level security;
