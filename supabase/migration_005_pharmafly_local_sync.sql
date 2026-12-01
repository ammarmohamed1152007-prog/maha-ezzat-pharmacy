-- PharmaFly local export sync groundwork. This does not connect to PharmaFly by itself.
alter table public.products
  add column if not exists barcode text,
  add column if not exists pharmafly_external_id text,
  add column if not exists stock_quantity integer not null default 0 check (stock_quantity >= 0),
  add column if not exists inventory_source text,
  add column if not exists inventory_synced_at timestamptz;

create unique index if not exists products_pharmafly_external_id_unique
  on public.products(pharmafly_external_id)
  where pharmafly_external_id is not null;

create index if not exists products_barcode_idx
  on public.products(barcode)
  where barcode is not null;

create table if not exists public.pharmafly_sync_runs (
  id uuid primary key default gen_random_uuid(),
  source text not null default 'local_csv_agent',
  status text not null check (status in ('success','partial','failed')),
  received_count integer not null default 0,
  created_count integer not null default 0,
  updated_count integer not null default 0,
  error_count integer not null default 0,
  message text,
  created_at timestamptz not null default now()
);

alter table public.pharmafly_sync_runs enable row level security;
revoke all on public.pharmafly_sync_runs from anon, authenticated, public;
drop policy if exists "admin read pharmafly sync runs" on public.pharmafly_sync_runs;
create policy "admin read pharmafly sync runs" on public.pharmafly_sync_runs
  for select to authenticated using (public.is_admin());

comment on column public.products.stock_quantity is 'Synced inventory quantity from the approved inventory source. Zero means unavailable.';
comment on column public.products.pharmafly_external_id is 'Stable product ID from PharmaFly; used to match synced records.';
comment on column public.products.inventory_source is 'System that most recently synced inventory fields.';
