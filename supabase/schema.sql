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
  strip_price numeric(10,2) check (strip_price is null or strip_price >= 0),
  strips_per_box integer not null default 1 check (strips_per_box >= 1),
  dosage_form text not null default 'tablet' check (dosage_form in ('tablet','capsule','suppository','effervescent','syrup','suspension','drops','eye_drops','ear_drops','nasal_drops','spray','inhaler','injection','ampoule','vial','cream','ointment','gel','lotion','shampoo','conditioner','soap','cleanser','sunscreen','powder','sachet','granules','solution','mouthwash','toothpaste','deodorant','perfume','body_splash','patch','enema','medical_device','bandage','other')),
  category_id uuid references public.categories(id) on delete set null,
  image_url text,
  manufacturer text,
  active_ingredient text,
  is_available boolean not null default true,
  is_visible boolean not null default true,
  can_sell_by_strip boolean not null default false,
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
  customer_address text,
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
  line_total numeric(10,2) not null,
  purchase_unit text not null default 'box' check (purchase_unit in ('box', 'strip'))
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

-- 5. ADMIN ALLOWLIST ------------------------------------------------
-- Only users explicitly inserted here are pharmacy administrators.
-- A normal Supabase Auth account (including one created through public
-- sign-up) must never become an admin merely by being authenticated.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;

-- If the admin account already exists, allowlist it automatically.
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('maha-ezzat@maha-ezzat-pharmacy.local')
on conflict (user_id) do nothing;

-- ============================================================
-- ROW LEVEL SECURITY
-- Public (anon, and anonymous-auth customer sessions used for the
-- prescription upload feature) get read-only access to visible
-- products, active categories and settings. Order creation is restricted
-- to the validated SECURITY DEFINER RPC below; only the real pharmacy
-- admin can read/update/delete customer orders.
-- ============================================================

-- Anonymous Sign-In sessions carry role = 'authenticated'. The helper
-- below excludes them and also requires an explicit admin_users allowlist
-- entry, so ordinary authenticated accounts cannot become administrators.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select
    auth.role() = 'authenticated'
    and coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false) = false
    and exists (
      select 1 from public.admin_users a where a.user_id = auth.uid()
    );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- PROMOTIONAL OFFERS ----------------------------------------------
create table if not exists public.offers (
  id uuid primary key default gen_random_uuid(), title_ar text not null, title_en text not null default '',
  description_ar text, description_en text, badge_ar text, badge_en text, image_url text,
  link_url text not null default '/shop', is_active boolean not null default false,
  starts_at timestamptz, ends_at timestamptz, sort_order integer not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  constraint offers_title_length check (length(trim(title_ar)) between 1 and 120),
  constraint offers_link_length check (length(link_url) <= 500),
  constraint offers_time_window check (starts_at is null or ends_at is null or ends_at > starts_at)
);
create index if not exists offers_active_sort_idx on public.offers(is_active, sort_order, created_at desc);
alter table public.offers enable row level security;
drop policy if exists "public read active offers" on public.offers;
create policy "public read active offers" on public.offers for select using (is_active = true and (starts_at is null or starts_at <= now()) and (ends_at is null or ends_at > now()));
drop policy if exists "admin manage offers" on public.offers;
create policy "admin manage offers" on public.offers for all using (public.is_admin()) with check (public.is_admin());
drop trigger if exists trg_offers_updated_at on public.offers;
create trigger trg_offers_updated_at before update on public.offers for each row execute function public.set_updated_at();

alter table public.categories enable row level security;
alter table public.products enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.settings enable row level security;

-- Categories: public can read active ones, admin can do everything
create policy "public read active categories" on public.categories
  for select using (is_active = true or public.is_admin());
create policy "admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

-- Products: public can read visible ones, admin can do everything
create policy "public read visible products" on public.products
  for select using (is_visible = true or public.is_admin());
create policy "admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

-- Orders: only administrators can read/update/delete orders.
-- Public order creation is performed by the SECURITY DEFINER RPC below,
-- which writes the order and its items atomically without exposing SELECT.
create policy "admin read orders" on public.orders
  for select using (public.is_admin());
create policy "admin update orders" on public.orders
  for update using (public.is_admin());
create policy "admin delete orders" on public.orders
  for delete using (public.is_admin());

-- Keep direct table inserts unavailable to browser roles. The RPC below is
-- the only public order-creation entry point and calculates trusted prices.
revoke insert on public.orders, public.order_items from public, anon, authenticated;

-- Order items: only administrators can read/manage saved order items.
create policy "admin read order items" on public.order_items
  for select using (public.is_admin());
create policy "admin manage order items" on public.order_items
  for all using (public.is_admin());

-- Create an order and its line items atomically. The function validates
-- products and calculates prices on the database side. Its UUID return
-- value is only for the order created by this call; customers receive no
-- SELECT access to customer/order tables.
create or replace function public.place_order(
  p_customer_name text,
  p_customer_phone text,
  p_customer_address text,
  p_notes text,
  p_locale text,
  p_items jsonb
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_order_id uuid;
  v_item jsonb;
  v_product_id uuid;
  v_quantity integer;
  v_purchase_unit text;
  v_product_name text;
  v_unit_price numeric(10,2);
  v_can_sell_by_strip boolean;
  v_total numeric(10,2) := 0;
begin
  if coalesce(length(trim(p_customer_name)), 0) = 0
     or length(trim(p_customer_name)) > 120
     or coalesce(length(trim(p_customer_phone)), 0) = 0
     or length(trim(p_customer_phone)) > 30
     or length(coalesce(p_notes, '')) > 1000 then
    raise exception 'Invalid customer details';
  end if;

  if p_locale is null or p_locale not in ('ar', 'en') then
    raise exception 'Unsupported locale';
  end if;

  if jsonb_typeof(p_items) is distinct from 'array' then
    raise exception 'Invalid order items';
  end if;

  if jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'Invalid order items';
  end if;

  insert into public.orders (
    customer_name, customer_phone, customer_address, notes, total, status
  ) values (
    trim(p_customer_name), trim(p_customer_phone), nullif(trim(coalesce(p_customer_address, '')), ''),
    nullif(trim(coalesce(p_notes, '')), ''), 0, 'new'
  ) returning id into v_order_id;

  for v_item in select value from jsonb_array_elements(p_items)
  loop
    if jsonb_typeof(v_item) is distinct from 'object' then
      raise exception 'Invalid order item';
    end if;

    v_product_id := nullif(v_item ->> 'product_id', '')::uuid;
    v_quantity := (v_item ->> 'quantity')::integer;
    v_purchase_unit := coalesce(v_item ->> 'purchase_unit', 'box');

    if v_product_id is null or v_quantity is null or v_quantity < 1 or v_quantity > 100 then
      raise exception 'Invalid order item';
    end if;

    if v_purchase_unit not in ('box', 'strip') then
      raise exception 'Invalid purchase unit';
    end if;

    select
      case when p_locale = 'ar' then p.name_ar else p.name_en end,
      case when v_purchase_unit = 'strip' then p.strip_price else p.price end,
      p.can_sell_by_strip
    into v_product_name, v_unit_price, v_can_sell_by_strip
    from public.products p
    where p.id = v_product_id
      and p.is_visible = true
      and p.is_available = true
    for share;

    if not found then
      raise exception 'A product is no longer available';
    end if;

    if v_purchase_unit = 'strip' and not v_can_sell_by_strip then
      raise exception 'This product cannot be sold by strip';
    end if;
    if v_unit_price is null or v_unit_price < 0 then
      raise exception 'Product price is not configured';
    end if;

    insert into public.order_items (
      order_id, product_id, product_name, unit_price, quantity, line_total, purchase_unit
    ) values (
      v_order_id, v_product_id, v_product_name, v_unit_price,
      v_quantity, v_unit_price * v_quantity, v_purchase_unit
    );

    v_total := v_total + (v_unit_price * v_quantity);
  end loop;

  update public.orders set total = v_total where id = v_order_id;
  return v_order_id;
end;
$$;

revoke all on function public.place_order(text, text, text, text, text, jsonb) from public;
grant execute on function public.place_order(text, text, text, text, text, jsonb) to anon, authenticated;

-- Settings: public can read, only admin can update
create policy "public read settings" on public.settings
  for select using (true);
create policy "admin update settings" on public.settings
  for update using (public.is_admin());

-- ============================================================
-- STORAGE: bucket for product images
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('product-images', 'product-images', true, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit = 8388608, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy "public read product images"
on storage.objects for select
using (bucket_id = 'product-images');

create policy "admin upload product images"
on storage.objects for insert
with check (bucket_id = 'product-images' and public.is_admin());

create policy "admin update product images"
on storage.objects for update
using (bucket_id = 'product-images' and public.is_admin());

create policy "admin delete product images"
on storage.objects for delete
using (bucket_id = 'product-images' and public.is_admin());

-- ============================================================
-- STORAGE: private bucket for prescription uploads
-- Not public — the only access path is a short-lived signed URL
-- generated at upload time and sent to the pharmacy via WhatsApp.
-- ============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('prescriptions', 'prescriptions', false, 8388608, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set file_size_limit = 8388608, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

create policy "customers upload own prescription"
on storage.objects for insert
with check (bucket_id = 'prescriptions' and auth.uid() is not null and name ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\\.(jpg|jpeg|png|webp)

create policy "customers read own prescription"
on storage.objects for select
using (bucket_id = 'prescriptions' and owner = auth.uid());

create policy "admin read all prescriptions"
on storage.objects for select
using (bucket_id = 'prescriptions' and public.is_admin());

-- NOTE: Anonymous Sign-Ins must be enabled in Supabase Dashboard ->
-- Authentication -> Sign In / Providers for prescription uploads to
-- work (customers never see a login — it's a silent, invisible
-- session created only to scope their uploaded file privately).

-- ============================================================
-- SEED: starter categories (edit/add more from the Admin Dashboard)
-- ============================================================
insert into public.categories (name_ar,name_en,sort_order)
select v.name_ar,v.name_en,v.sort_order from (values
  ('أدوية','Medicines',1),
  ('فيتامينات ومكملات غذائية','Vitamins & Supplements',2),
  ('العناية بالبشرة','Skincare',3),
  ('العناية بالشعر','Hair Care',4),
  ('مستلزمات الأطفال','Baby Care',5),
  ('العناية الشخصية','Personal Care',6),
  ('مستلزمات طبية','Medical Supplies',7),
  ('العناية بالأسنان','Dental Care',8),
  ('مسكنات الألم','Pain Relief',9),
  ('نزلات البرد والإنفلونزا','Cold & Flu',10),
  ('العناية بالمرأة','Women''s Care',11),
  ('أخرى','Other',12),
  ('مستحضرات التجميل والمكياج','Cosmetics & Makeup',13),
  ('الشامبو والبلسم','Shampoo & Conditioner',14),
  ('العطور والسبلاش','Perfumes & Body Splash',15),
  ('مزيلات العرق','Deodorants',16),
  ('العناية بالجسم والاستحمام','Body Care & Bath',17),
  ('واقي الشمس','Sun Protection',18),
  ('الحلاقة والعناية بالرجال','Shaving & Men''s Care',19),
  ('الأمومة والرضاعة','Maternity & Breastfeeding',20),
  ('الإسعافات الأولية والجروح','First Aid & Wound Care',21),
  ('الأجهزة والمستلزمات الطبية','Medical Devices & Equipment',22),
  ('العناية بالعين والعدسات','Eye Care & Contact Lenses',23),
  ('العناية بالقدم','Foot Care',24),
  ('النظافة النسائية','Feminine Hygiene',25),
  ('مستلزمات كبار السن','Elderly Care',26)
) as v(name_ar,name_en,sort_order)
where not exists (select 1 from public.categories c where c.name_ar=v.name_ar);

);

create policy "customers read own prescription"
on storage.objects for select
using (bucket_id = 'prescriptions' and owner = auth.uid());

create policy "admin read all prescriptions"
on storage.objects for select
using (bucket_id = 'prescriptions' and public.is_admin());

-- NOTE: Anonymous Sign-Ins must be enabled in Supabase Dashboard ->
-- Authentication -> Sign In / Providers for prescription uploads to
-- work (customers never see a login — it's a silent, invisible
-- session created only to scope their uploaded file privately).

-- ============================================================
-- SEED: starter categories (edit/add more from the Admin Dashboard)
-- ============================================================
insert into public.categories (name_ar,name_en,sort_order)
select v.name_ar,v.name_en,v.sort_order from (values
  ('أدوية','Medicines',1),
  ('فيتامينات ومكملات غذائية','Vitamins & Supplements',2),
  ('العناية بالبشرة','Skincare',3),
  ('العناية بالشعر','Hair Care',4),
  ('مستلزمات الأطفال','Baby Care',5),
  ('العناية الشخصية','Personal Care',6),
  ('مستلزمات طبية','Medical Supplies',7),
  ('العناية بالأسنان','Dental Care',8),
  ('مسكنات الألم','Pain Relief',9),
  ('نزلات البرد والإنفلونزا','Cold & Flu',10),
  ('العناية بالمرأة','Women''s Care',11),
  ('أخرى','Other',12),
  ('مستحضرات التجميل والمكياج','Cosmetics & Makeup',13),
  ('الشامبو والبلسم','Shampoo & Conditioner',14),
  ('العطور والسبلاش','Perfumes & Body Splash',15),
  ('مزيلات العرق','Deodorants',16),
  ('العناية بالجسم والاستحمام','Body Care & Bath',17),
  ('واقي الشمس','Sun Protection',18),
  ('الحلاقة والعناية بالرجال','Shaving & Men''s Care',19),
  ('الأمومة والرضاعة','Maternity & Breastfeeding',20),
  ('الإسعافات الأولية والجروح','First Aid & Wound Care',21),
  ('الأجهزة والمستلزمات الطبية','Medical Devices & Equipment',22),
  ('العناية بالعين والعدسات','Eye Care & Contact Lenses',23),
  ('العناية بالقدم','Foot Care',24),
  ('النظافة النسائية','Feminine Hygiene',25),
  ('مستلزمات كبار السن','Elderly Care',26)
) as v(name_ar,name_en,sort_order)
where not exists (select 1 from public.categories c where c.name_ar=v.name_ar);


-- 7. PHARMAFLY LOCAL CSV SYNC (optional integration groundwork) --------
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
revoke all on public.pharmafly_sync_runs from anon, public;
revoke all on public.pharmafly_sync_runs from authenticated;
grant select on public.pharmafly_sync_runs to authenticated;
drop policy if exists "admin read pharmafly sync runs" on public.pharmafly_sync_runs;
create policy "admin read pharmafly sync runs" on public.pharmafly_sync_runs
  for select to authenticated using (public.is_admin());
