-- Supabase starting point: every table is locked, and only active staff of a shop can read its rows.
-- No write policies are included on purpose: until each module adds tested ones, all client writes are refused.
create or replace function is_staff(target uuid) returns boolean language sql stable security definer set search_path = public
as $$ select exists (select 1 from staff where shop_id = target and user_id = auth.uid() and active) $$;
do $$ declare t text; begin
  for t in select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' loop
    execute format('alter table %I enable row level security', t);
    execute format('create policy staff_read on %I for select using (is_staff(%s))', t, case when t='shops' then 'id' else 'shop_id' end);
  end loop; end $$;
-- Cashiers must not see purchase prices: before Phase 8, move cost columns behind an owner-only view or table.
