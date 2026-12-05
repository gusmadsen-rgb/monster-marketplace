-- Step 3: payments. Run once in Supabase: SQL Editor -> New query -> Run.
-- Only the website's server (using the secret key) can write these tables; members can read their own rows.

-- Each seller's Stripe payout account.
create table if not exists public.seller_accounts (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  stripe_account_id text unique not null,
  payouts_ready boolean not null default false,
  updated_at timestamptz not null default now()
);

-- One row per purchase. Money is held by Monster Marketplace until the buyer confirms the card arrived.
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  listing_id uuid references public.listings(id) on delete set null,
  buyer_id uuid not null references public.profiles(id),
  seller_id uuid not null references public.profiles(id),
  title text not null,
  photo text,
  amount numeric(10,2) not null,        -- what the buyer paid
  fee numeric(10,2) not null,           -- Monster Marketplace's 15%
  seller_amount numeric(10,2) not null, -- the seller's 85%
  status text not null default 'paid' check (status in ('paid','shipped','completed','refunded')),
  shipping jsonb,                       -- buyer's name and address, shown to the seller
  tracking text,
  stripe_session_id text unique not null,
  payment_intent text,
  charge_id text,
  transfer_id text,
  created_at timestamptz not null default now(),
  shipped_at timestamptz,
  completed_at timestamptz
);
create index if not exists orders_buyer_idx on public.orders (buyer_id);
create index if not exists orders_seller_idx on public.orders (seller_id);

alter table public.seller_accounts enable row level security;
alter table public.orders enable row level security;
drop policy if exists "see own payout account" on public.seller_accounts;
create policy "see own payout account" on public.seller_accounts for select using (auth.uid() = user_id);
drop policy if exists "see own orders" on public.orders;
create policy "see own orders" on public.orders for select using (auth.uid() = buyer_id or auth.uid() = seller_id);

grant select on public.seller_accounts, public.orders to authenticated;
