-- Migration 004: product packaging, dosage form, and pickup-only checkout
alter table public.products add column if not exists strip_price numeric(10,2), add column if not exists strips_per_box integer not null default 1, add column if not exists dosage_form text not null default 'tablet';
alter table public.products drop constraint if exists products_strip_price_check, add constraint products_strip_price_check check (strip_price is null or strip_price >= 0), drop constraint if exists products_strips_per_box_check, add constraint products_strips_per_box_check check (strips_per_box >= 1), drop constraint if exists products_dosage_form_check, add constraint products_dosage_form_check check (dosage_form in ('cream','tablet','suppository','effervescent'));
alter table public.orders alter column customer_address drop not null;
create or replace function public.place_order(p_customer_name text,p_customer_phone text,p_customer_address text,p_notes text,p_locale text,p_items jsonb)
returns uuid language plpgsql security definer set search_path = '' as $$
declare v_order_id uuid; v_item jsonb; v_product_id uuid; v_quantity integer; v_purchase_unit text; v_product_name text; v_unit_price numeric(10,2); v_can_sell_by_strip boolean; v_total numeric(10,2):=0;
begin
 if coalesce(length(trim(p_customer_name)),0)=0 or length(trim(p_customer_name))>120 or coalesce(length(trim(p_customer_phone)),0)=0 or length(trim(p_customer_phone))>30 or length(coalesce(p_notes,''))>1000 then raise exception 'Invalid customer details'; end if;
 if p_locale is null or p_locale not in ('ar','en') then raise exception 'Unsupported locale'; end if;
 if jsonb_typeof(p_items) is distinct from 'array' or jsonb_array_length(p_items)<1 or jsonb_array_length(p_items)>50 then raise exception 'Invalid order items'; end if;
 insert into public.orders(customer_name,customer_phone,customer_address,notes,total,status) values(trim(p_customer_name),trim(p_customer_phone),null,nullif(trim(coalesce(p_notes,'')),''),0,'new') returning id into v_order_id;
 for v_item in select value from jsonb_array_elements(p_items) loop
  if jsonb_typeof(v_item) is distinct from 'object' then raise exception 'Invalid order item'; end if;
  v_product_id:=nullif(v_item->>'product_id','')::uuid; v_quantity:=(v_item->>'quantity')::integer; v_purchase_unit:=coalesce(v_item->>'purchase_unit','box');
  if v_product_id is null or v_quantity is null or v_quantity<1 or v_quantity>100 then raise exception 'Invalid order item'; end if;
  if v_purchase_unit not in ('box','strip') then raise exception 'Invalid purchase unit'; end if;
  select case when p_locale='ar' then p.name_ar else p.name_en end,case when v_purchase_unit='strip' then p.strip_price else p.price end,p.can_sell_by_strip into v_product_name,v_unit_price,v_can_sell_by_strip from public.products p where p.id=v_product_id and p.is_visible=true and p.is_available=true for share;
  if not found then raise exception 'A product is no longer available'; end if;
  if v_purchase_unit='strip' and not v_can_sell_by_strip then raise exception 'This product cannot be sold by strip'; end if;
  if v_unit_price is null or v_unit_price<0 then raise exception 'Product price is not configured'; end if;
  insert into public.order_items(order_id,product_id,product_name,unit_price,quantity,line_total,purchase_unit) values(v_order_id,v_product_id,v_product_name,v_unit_price,v_quantity,v_unit_price*v_quantity,v_purchase_unit);
  v_total:=v_total+(v_unit_price*v_quantity);
 end loop;
 update public.orders set total=v_total where id=v_order_id; return v_order_id;
end; $$;
revoke all on function public.place_order(text,text,text,text,text,jsonb) from public;
grant execute on function public.place_order(text,text,text,text,text,jsonb) to anon,authenticated;
