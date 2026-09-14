-- ============================================================
-- Maha Ezzat Pharmacy — Supabase schema
-- Run this once in Supabase Dashboard -> SQL Editor -> New query
-- ============================================================

-- 1. CATEGORIES -------------------------------------------------
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  is_active boolean not null default true,
  sort_order int not null default 0,
  created_at timestamptz not null default now()
);

-- 2. PRODUCTS -----------------------------------------------------
create table if not exists public.products (
  id uuid primary key default gen_random_uuid(),
  name_ar text not null,
  name_en text not null,
  description_ar text,
  description_en text,
  price numeric(10,2) not null check (price >= 0),
  category_id uuid references public.categories(id) on delete set null,
  image_url text,
  manufacturer text,
  active_ingredient text,
  is_available boolean not null default true,
  is_visible boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists products_category_idx on public.products(category_id);
create index if not exists products_visible_idx on public.products(is_visible);

-- 3. ORDERS ---------------------------------------------------------
create table if not exists public.orders (
  id uuid primary key default gen_random_uuid(),
  customer_name text not null,
  customer_phone text not null,
  customer_address text not null,
  notes text,
  total numeric(10,2) not null,
  status text not null default 'new'
    check (status in ('new','confirmed','preparing','ready','delivered','cancelled')),
  created_at timestamptz not null default now()
);

create table if not exists public.order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  product_id uuid references public.products(id) on delete set null,
  product_name text not null,
  unit_price numeric(10,2) not null,
  quantity int not null check (quantity > 0),
  line_total numeric(10,2) not null
);

-- 4. PHARMACY SETTINGS (single row) ----------------------------------
create table if not exists public.settings (
  id int primary key default 1,
  pharmacy_name_ar text not null default 'صيدلية دكتورة مها عزت',
  pharmacy_name_en text not null default 'Maha Ezzat Pharmacy',
  phone_1 text not null default '01229142062',
  phone_2 text not null default '01022812015',
  whatsapp_number text not null default '201022812015',
  address_ar text not null default 'كفر الدوار، كوم دفشو، عزبة القصر الأبيض',
  address_en text not null default 'Kafr El Dawar, Kom Dafsho, Ezbet El Kasr El Abyad, Egypt',
  opening_hours text not null default '9:00 AM – 1:00 AM',
  facebook_url text default 'https://www.facebook.com/share/19PZ2FuFLu/',
  google_maps_url text default 'https://maps.app.goo.gl/2nwmMyKELHZh6RBq7?g_st=aw',
  constraint single_row check (id = 1)
);
insert into public.settings (id) values (1) on conflict (id) do nothing;

-- updated_at trigger for products
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists trg_products_updated_at on public.products;
create trigger trg_products_updated_at
before update on public.products
for each row execute function public.set_updated_at();

-- ============================================================
-- ROW LEVEL SECURITY
-- Public (anon) visitors: read-only access to visible products,
-- active categories and settings, and can INSERT orders.
-- Only authenticated users (the pharmacy admin) can write
-- products/categories/settings and read/update orders.
-- ============================================================

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;

-- Categories: public can read active ones, admin can do everything
create policy "public read active categories" on public.categories
  for select using (is_active = true or auth.role() = 'authenticated');
create policy "admin manage categories" on public.categories
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Products: public can read visible ones, admin can do everything
create policy "public read visible products" on public.products
  for select using (is_visible = true or auth.role() = 'authenticated');
create policy "admin manage products" on public.products
  for all using (auth.role() = 'authenticated') with check (auth.role() = 'authenticated');

-- Orders: public can INSERT (place an order) but not read others' orders.
-- Admin (authenticated) can read/update/delete all orders.
create policy "public can create orders" on public.orders
  for insert with check (true);
create policy "admin read orders" on public.orders
  for select using (auth.role() = 'authenticated');
create policy "admin update orders" on public.orders
  for update using (auth.role() = 'authenticated');
create policy "admin delete orders" on public.orders
  for delete using (auth.role() = 'authenticated');

-- Order items follow the same pattern
create policy "public can create order items" on public.order_items
  for insert with check (true);
create policy "admin read order items" on public.order_items
  for select using (auth.role() = 'authenticated');
create policy "admin manage order items" on public.order_items
  for all using (auth.role() = 'authenticated');

-- Settings: public can read, only admin can update
create policy "public read settings" on public.settings
  for select using (true);
create policy "admin update settings" on public.settings
  for update using (auth.role() = 'authenticated');

-- ============================================================
-- STORAGE: bucket for product images
-- ============================================================
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

create policy "public read product images"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "admin upload product images"
on storage.objects for insert
with check (bucket_id = 'product-images' and auth.role() = 'authenticated');

create policy "admin update product images"
on storage.objects for update
using (bucket_id = 'product-images' and auth.role() = 'authenticated');

create policy "admin delete product images"
on storage.objects for delete
using (bucket_id = 'product-images' and auth.role() = 'authenticated');

-- ============================================================
-- SEED: starter categories (edit/add more from the Admin Dashboard)
-- ============================================================
insert into public.categories (name_ar, name_en, sort_order) values
  ('أدوية', 'Medicines', 1),
  ('فيتامينات ومكملات غذائية', 'Vitamins & Supplements', 2),
  ('العناية بالبشرة', 'Skincare', 3),
  ('العناية بالشعر', 'Hair Care', 4),
  ('مستلزمات الأطفال', 'Baby Care', 5),
  ('العناية الشخصية', 'Personal Care', 6),
  ('مستلزمات طبية', 'Medical Supplies', 7),
  ('العناية بالأسنان', 'Dental Care', 8),
  ('مسكنات الألم', 'Pain Relief', 9),
  ('نزلات البرد والإنفلونزا', 'Cold & Flu', 10),
  ('العناية بالمرأة', 'Women''s Care', 11),
  ('أخرى', 'Other', 12)
on conflict do nothing;
