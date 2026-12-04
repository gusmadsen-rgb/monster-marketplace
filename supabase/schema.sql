-- Monster Marketplace database. Paste into Supabase: SQL Editor -> New query -> Run.

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  location text,
  rating numeric(2,1) not null default 5.0,
  stripe_account_id text,          -- filled in when the seller connects Stripe payouts
  created_at timestamptz not null default now()
);

create table if not exists public.listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references public.profiles(id) on delete cascade,
  name text not null,
  set_name text not null,
  card_number text not null default '',
  hp int,
  energy text not null default 'Psychic',
  condition text not null check (condition in ('Mint','Near Mint','Lightly Played','Moderately Played','Damaged')),
  grade text not null default 'Raw',            -- 'Raw' or e.g. 'PSA 9'
  price numeric(10,2) not null check (price > 0), -- asking price, or estimated value for trades
  holo boolean not null default false,
  sealed boolean not null default false,
  mode text not null check (mode in ('sale','trade','both')),
  photos text[] not null default '{}',
  status text not null default 'active' check (status in ('active','sold','traded','removed')),
  created_at timestamptz not null default now()
);
create index if not exists listings_set_idx on public.listings (set_name) where status = 'active';

-- Listings joined with the seller's public details, in the shape the website reads.
create or replace view public.listings_public with (security_invoker = true) as
  select l.*, p.username as seller, p.rating as seller_rating, coalesce(p.location, '') as location
  from public.listings l join public.profiles p on p.id = l.seller_id;

-- Security: anyone can browse; only the owner can create or change their own rows.
alter table public.profiles enable row level security;
alter table public.listings enable row level security;
create policy "profiles are public" on public.profiles for select using (true);
create policy "edit own profile" on public.profiles for all using (auth.uid() = id) with check (auth.uid() = id);
create policy "listings are public" on public.listings for select using (true);
create policy "create own listings" on public.listings for insert with check (auth.uid() = seller_id);
create policy "edit own listings" on public.listings for update using (auth.uid() = seller_id);
create policy "delete own listings" on public.listings for delete using (auth.uid() = seller_id);

-- Let the website's public key read listings, and signed-in users manage their own rows (RLS above still applies).
grant usage on schema public to anon, authenticated;
grant select on public.profiles, public.listings, public.listings_public to anon, authenticated;
grant insert, update, delete on public.profiles, public.listings to authenticated;
