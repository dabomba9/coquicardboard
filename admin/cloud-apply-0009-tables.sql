-- Cloud apply, part 1 of 2 — TABLES ONLY.
--
-- Migration 0009 applies cleanly to a LOCAL stack, where the SQL runs as a
-- superuser. In the hosted dashboard's SQL editor the storage-policy statements
-- ("create policy ... on storage.objects") can fail for lack of ownership of
-- that table — and because the editor runs a script as ONE transaction, that
-- single failure rolls the whole thing back, tables included. Hence the split.
--
-- Run this on its own. The bucket itself is already created via the Storage API;
-- the storage policies are part 2 (see admin/cloud-apply-0009-storage.sql).
--
-- Re-runnable.

create table if not exists public.user_cards (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  catalog     text not null,
  name        text not null,
  card_number text,
  year        smallint,
  print_run   int,
  note        text,
  value_cents bigint,
  ebay_query  text,
  owned       boolean not null default false,
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  constraint user_cards_name_chk  check (length(btrim(name)) between 1 and 200),
  constraint user_cards_note_chk  check (note is null or length(note) <= 500),
  constraint user_cards_value_chk check (value_cents is null or value_cents >= 0),
  constraint user_cards_year_chk  check (year is null or year between 1900 and 2100)
);
create index if not exists user_cards_user_idx on public.user_cards (user_id, catalog, sort_order);

drop trigger if exists user_cards_updated_at on public.user_cards;
create trigger user_cards_updated_at
  before update on public.user_cards
  for each row execute function public.set_updated_at();

create table if not exists public.user_card_photos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  card_id      uuid references public.cards(id) on delete cascade,
  user_card_id uuid references public.user_cards(id) on delete cascade,
  storage_path text not null,
  public_url   text not null,
  kind         text not null default 'front',
  caption      text,
  created_at   timestamptz not null default now(),
  constraint user_card_photos_target_chk check ((card_id is not null) <> (user_card_id is not null)),
  constraint user_card_photos_kind_chk    check (kind in ('front','back','other')),
  constraint user_card_photos_caption_chk check (caption is null or length(caption) <= 200)
);
create index if not exists user_card_photos_user_idx  on public.user_card_photos (user_id);
create index if not exists user_card_photos_card_idx  on public.user_card_photos (card_id);
create index if not exists user_card_photos_ucard_idx on public.user_card_photos (user_card_id);

alter table public.user_cards       enable row level security;
alter table public.user_card_photos enable row level security;

drop policy if exists "user_cards_all_own" on public.user_cards;
create policy "user_cards_all_own" on public.user_cards
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "user_card_photos_all_own" on public.user_card_photos;
create policy "user_card_photos_all_own" on public.user_card_photos
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());
