create table if not exists public.store_orders (
  id uuid primary key,
  status text not null default 'pending',
  buyer_name text not null,
  buyer_email text not null,
  buyer_phone text not null,
  shipping_address jsonb not null,
  items jsonb not null,
  subtotal numeric(12,2) not null,
  shipping_cost numeric(12,2) not null default 0,
  total numeric(12,2) not null,
  currency text not null default 'MXN',
  mp_preference_id text,
  mp_payment_id text,
  mp_payment_status_detail text,
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists store_orders_created_at_idx on public.store_orders (created_at desc);
create index if not exists store_orders_status_idx on public.store_orders (status);
create unique index if not exists store_orders_mp_payment_id_idx on public.store_orders (mp_payment_id) where mp_payment_id is not null;
alter table public.store_orders enable row level security;
-- No se crean políticas públicas: pedidos y domicilios solo se consultan desde el servidor con la service role key.
