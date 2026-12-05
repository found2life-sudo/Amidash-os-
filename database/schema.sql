-- Shop2Ami Supabase starter schema. Review with a database administrator before production.
create extension if not exists pgcrypto;
create type public.market_role as enum ('buyer','seller','admin');
create type public.review_state as enum ('pending','approved','rejected','suspended');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '', role public.market_role not null default 'buyer',
  country_code char(2), created_at timestamptz not null default now()
);
create table public.stores (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references public.profiles(id),
  name text not null, description text not null default '', country_code char(2) not null,
  approval public.review_state not null default 'pending', created_at timestamptz not null default now()
);
create table public.products (
  id uuid primary key default gen_random_uuid(), store_id uuid not null references public.stores(id),
  name text not null, description text not null, category text not null,
  price_minor bigint not null check (price_minor >= 0), currency char(3) not null,
  stock integer not null default 0 check (stock >= 0), country_code char(2) not null,
  image_urls text[] not null default '{}', video_url text,
  approval public.review_state not null default 'pending', created_at timestamptz not null default now()
);
create table public.orders (
  id uuid primary key default gen_random_uuid(), buyer_id uuid not null references public.profiles(id),
  status text not null default 'pending_payment' check (status in ('pending_payment','paid','processing','shipped','delivered','cancelled','refunded')),
  currency char(3) not null, subtotal_minor bigint not null check (subtotal_minor >= 0),
  shipping_minor bigint not null default 0 check (shipping_minor >= 0), created_at timestamptz not null default now()
);
create table public.order_items (
  id uuid primary key default gen_random_uuid(), order_id uuid not null references public.orders(id),
  product_id uuid not null references public.products(id), quantity integer not null check (quantity > 0),
  unit_price_minor bigint not null check (unit_price_minor >= 0)
);
create table public.reviews (
  id uuid primary key default gen_random_uuid(), buyer_id uuid not null references public.profiles(id),
  product_id uuid not null references public.products(id), rating smallint not null check (rating between 1 and 5),
  body text not null default '', created_at timestamptz not null default now(), unique(buyer_id,product_id)
);
create table public.activity_log (
  id bigint generated always as identity primary key, actor_id uuid references public.profiles(id),
  action text not null, object_type text not null, object_id uuid, details jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index products_approved_country on public.products(approval,country_code,category);
create index stores_owner on public.stores(owner_id);
create index orders_buyer on public.orders(buyer_id,created_at desc);

alter table public.profiles enable row level security;
alter table public.stores enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.reviews enable row level security;
alter table public.activity_log enable row level security;

-- Public buyers see only approved listings; users can read and update their own profile.
create policy "profiles own read" on public.profiles for select using (auth.uid() = id);
create policy "profiles own update" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);
create policy "approved products public read" on public.products for select using (approval = 'approved');
create policy "approved stores public read" on public.stores for select using (approval = 'approved');
create policy "buyer reads own orders" on public.orders for select using (auth.uid() = buyer_id);
create policy "buyer reads own order items" on public.order_items for select using (exists(select 1 from public.orders o where o.id=order_id and o.buyer_id=auth.uid()));
create policy "reviews public read" on public.reviews for select using (true);
-- Mutations, seller drafts, approvals, payment webhooks and audit writes must go through trusted server functions.
-- Do not grant browser clients direct access to the service-role key.
