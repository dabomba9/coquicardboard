-- Personal checklists: rows a signed-in user adds themselves, and photos they
-- upload. Everything here is owner-only — the shared `cards` catalog stays
-- admin/service-role write (0002), so a user extending their checklist can
-- never mutate the catalog other collectors read.
--
-- Two tables because a checklist row can be either:
--   * a catalog card  -> owned via a `holdings` row (existing machinery)
--   * a user's own row -> `user_cards`, which carries its own `owned` flag
--     since `holdings.card_id` is an FK to `cards` and can't point at it.

-- ---------------------------------------------------------------------------
-- user_cards: a card the owner added to a catalog's checklist themselves
-- ---------------------------------------------------------------------------
create table if not exists public.user_cards (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references auth.users(id) on delete cascade,
  catalog     text not null,                 -- matches cards.catalog (free text, 0006)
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

-- ---------------------------------------------------------------------------
-- user_card_photos: owner's own photos, on a catalog card OR on a user_cards row
-- ---------------------------------------------------------------------------
create table if not exists public.user_card_photos (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  card_id      uuid references public.cards(id) on delete cascade,
  user_card_id uuid references public.user_cards(id) on delete cascade,
  storage_path text not null,                -- object path in the `user-images` bucket
  public_url   text not null,
  kind         text not null default 'front',
  caption      text,
  created_at   timestamptz not null default now(),
  -- exactly one target
  constraint user_card_photos_target_chk check ((card_id is not null) <> (user_card_id is not null)),
  constraint user_card_photos_kind_chk    check (kind in ('front','back','other')),
  constraint user_card_photos_caption_chk check (caption is null or length(caption) <= 200)
);
create index if not exists user_card_photos_user_idx  on public.user_card_photos (user_id);
create index if not exists user_card_photos_card_idx  on public.user_card_photos (card_id);
create index if not exists user_card_photos_ucard_idx on public.user_card_photos (user_card_id);

-- ---------------------------------------------------------------------------
-- RLS: private to the owner, same shape as holdings / want_list (0002)
-- ---------------------------------------------------------------------------
alter table public.user_cards       enable row level security;
alter table public.user_card_photos enable row level security;

drop policy if exists "user_cards_all_own" on public.user_cards;
create policy "user_cards_all_own" on public.user_cards
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "user_card_photos_all_own" on public.user_card_photos;
create policy "user_card_photos_all_own" on public.user_card_photos
  for all using (user_id = auth.uid()) with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage: `user-images` bucket. Unlike card-images / vault-images (0004/0005),
-- which only the service-role key writes, the OWNER uploads here directly from
-- the browser session. Objects live under {user_id}/{uuid}.{ext}, and the write
-- policies pin the first path segment to auth.uid() so nobody can write into
-- (or delete out of) another user's folder.
--
-- Read is public, matching the other two buckets, so <img src> works without
-- signed URLs. Paths carry a random uuid and listing is not granted, so objects
-- aren't enumerable — but a URL, once shared, is viewable by anyone who has it.
--
-- CORRECTION (see 0010): "listing is not granted" was wrong. The select policy
-- below covers the whole bucket, and the list API is a select on
-- storage.objects, so anyone with the publishable key could enumerate it —
-- folder names are user ids. 0010 replaces that policy with an owner-scoped
-- one. The policy was never what made <img src> work; the bucket's public flag
-- is. Left here as applied; read 0010 for the current state.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'user-images', 'user-images', true, 10485760,
  array['image/jpeg','image/png','image/webp','image/avif']
)
on conflict (id) do update
  set public = true,
      file_size_limit = 10485760,
      allowed_mime_types = array['image/jpeg','image/png','image/webp','image/avif'];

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
