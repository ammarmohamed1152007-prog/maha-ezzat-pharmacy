-- Migration 003 — secure atomic public order creation
-- Run once in Supabase SQL Editor on an existing project.
-- This keeps customer/order tables private while allowing checkout to save
-- an order and its items in one database transaction.

-- Explicit admin allowlist. Authenticated users are not automatically
-- pharmacy admins, even if public Supabase sign-up is enabled.
create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
revoke all on public.admin_users from public, anon, authenticated;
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

-- Remove direct guest inserts. All public checkout writes now go through
-- the validated function below.
drop policy if exists "public can create orders" on public.orders;
drop policy if exists "public can create order items" on public.order_items;
revoke insert on public.orders, public.order_items from public, anon, authenticated;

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
     or coalesce(length(trim(p_customer_address)), 0) = 0
     or length(trim(p_customer_address)) > 500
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
    trim(p_customer_name), trim(p_customer_phone), trim(p_customer_address),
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
      p.price,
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
