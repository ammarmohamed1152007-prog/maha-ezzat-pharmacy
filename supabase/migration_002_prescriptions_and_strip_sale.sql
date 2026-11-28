-- ============================================================
-- Migration 002 — Prescription upload + Strip/Box sale
-- Run this ONCE in Supabase Dashboard -> SQL Editor -> New query,
-- on your EXISTING project. It only adds things; it does not drop
-- or rewrite any existing table, product, or order.
-- ============================================================

-- ------------------------------------------------------------
-- 0. SECURITY FIX (required before step 1)
-- ------------------------------------------------------------
-- Feature 1 (prescription upload) uses Supabase Anonymous Sign-In so a
-- customer's uploaded file can be scoped privately to their own upload
-- instead of being made fully public. However, an anonymous session's
-- JWT also carries role = 'authenticated' (with an is_anonymous claim).
-- Every existing "admin manage ..." policy in schema.sql currently
-- checks only `auth.role() = 'authenticated'` — which an anonymous
-- customer session would now also satisfy. Left unfixed, this would let
-- any site visitor bypass your admin protections on products, orders,
-- categories and settings the moment anonymous sign-in is enabled.
--
-- The private admin_users table is an explicit allowlist. Both anonymous
-- customers and ordinary Supabase Auth accounts are excluded unless their
-- user ID is deliberately added by the pharmacy owner.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;

-- Existing installs with the documented admin account are allowlisted here.
insert into public.admin_users (user_id)
select id from auth.users
where lower(email) = lower('maha-ezzat@maha-ezzat-pharmacy.local')
on conflict (user_id) do nothing;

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

-- Re-create existing admin policies using is_admin() instead of the
-- looser auth.role() = 'authenticated' check.
drop policy if exists "public read active categories" on public.categories;
create policy "public read active categories" on public.categories
  for select using (is_active = true or public.is_admin());
drop policy if exists "admin manage categories" on public.categories;
create policy "admin manage categories" on public.categories
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "public read visible products" on public.products;
create policy "public read visible products" on public.products
  for select using (is_visible = true or public.is_admin());
drop policy if exists "admin manage products" on public.products;
create policy "admin manage products" on public.products
  for all using (public.is_admin()) with check (public.is_admin());

drop policy if exists "admin read orders" on public.orders;
create policy "admin read orders" on public.orders
  for select using (public.is_admin());
drop policy if exists "admin update orders" on public.orders;
create policy "admin update orders" on public.orders
  for update using (public.is_admin());
drop policy if exists "admin delete orders" on public.orders;
create policy "admin delete orders" on public.orders
  for delete using (public.is_admin());

drop policy if exists "admin read order items" on public.order_items;
create policy "admin read order items" on public.order_items
  for select using (public.is_admin());
drop policy if exists "admin manage order items" on public.order_items;
create policy "admin manage order items" on public.order_items
  for all using (public.is_admin());

drop policy if exists "admin update settings" on public.settings;
create policy "admin update settings" on public.settings
  for update using (public.is_admin());

drop policy if exists "admin upload product images" on storage.objects;
create policy "admin upload product images"
on storage.objects for insert
with check (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin update product images" on storage.objects;
create policy "admin update product images"
on storage.objects for update
using (bucket_id = 'product-images' and public.is_admin());
drop policy if exists "admin delete product images" on storage.objects;
create policy "admin delete product images"
on storage.objects for delete
using (bucket_id = 'product-images' and public.is_admin());

-- IMPORTANT: after running this migration, enable Anonymous Sign-Ins
-- in Supabase Dashboard -> Authentication -> Sign In / Providers ->
-- "Allow anonymous sign-ins". Without this toggle, prescription
-- uploads will fail even though the code and policies are in place.

-- ------------------------------------------------------------
-- 1. FEATURE 1 — Prescription upload storage
-- ------------------------------------------------------------
-- Private bucket (public = false): files are NOT reachable by a plain
-- guessable URL. The only way to view one is a short-lived signed URL
-- generated at upload time and sent to the pharmacy via WhatsApp.
insert into storage.buckets (id, name, public)
values ('prescriptions', 'prescriptions', false)
on conflict (id) do nothing;

-- A customer (anonymous session) may upload into their own path and
-- later create a signed URL for what they just uploaded. The `owner`
-- column is set automatically by Storage to auth.uid() on upload, so
-- "owner = auth.uid()" scopes each customer session to only their own
-- file — not to every prescription ever uploaded.
drop policy if exists "customers upload own prescription" on storage.objects;
create policy "customers upload own prescription"
on storage.objects for insert
with check (bucket_id = 'prescriptions' and auth.uid() is not null);

drop policy if exists "customers read own prescription" on storage.objects;
create policy "customers read own prescription"
on storage.objects for select
using (bucket_id = 'prescriptions' and owner = auth.uid());

-- The pharmacy admin can also browse/read all prescriptions directly
-- in the Supabase dashboard if ever needed (e.g. if a WhatsApp message
-- was lost) without depending on the signed URL still being valid.
drop policy if exists "admin read all prescriptions" on storage.objects;
create policy "admin read all prescriptions"
on storage.objects for select
using (bucket_id = 'prescriptions' and public.is_admin());

-- ------------------------------------------------------------
-- 2. FEATURE 2 — Strip / full box sale
-- ------------------------------------------------------------
alter table public.products
  add column if not exists can_sell_by_strip boolean not null default false;

alter table public.order_items
  add column if not exists purchase_unit text not null default 'box'
    check (purchase_unit in ('box', 'strip'));

-- Existing products are untouched and default to can_sell_by_strip =
-- false (box only) until the admin explicitly enables strip sale from
-- the Edit Product form. Existing orders are untouched; their items
-- default to purchase_unit = 'box', which is what they always were.
