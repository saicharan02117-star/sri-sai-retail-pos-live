-- PostgreSQL 15+ / Supabase. PROPOSED design for Phase 2 onward; the Phase 1 app does not use it yet.
-- Money: bigint paise. Quantities: numeric(14,3). Times: timestamptz (shown in Asia/Kolkata).
-- Photos: files in object storage (IndexedDB while offline); only the path is stored here.

create table shops (
  id uuid primary key default gen_random_uuid(), name text not null, phone text, address text,
  upi_id text, gstin text, default_gst_rate numeric(5,2) not null default 0 check (default_gst_rate between 0 and 100),
  created_at timestamptz not null default now());
create table branches (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null,
  unique (shop_id, name), unique (shop_id, id));
create table staff (
  shop_id uuid not null references shops, user_id uuid not null, name text not null,
  role text not null check (role in ('owner','cashier')), permissions jsonb not null default '{}', active boolean not null default true,
  primary key (shop_id, user_id));

-- Every business table carries shop_id. Composite foreign keys stop rows linking across shops.
create table categories (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null, unique (shop_id,name), unique (shop_id,id));
create table brands (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null, manufacturer text, unique (shop_id,name), unique (shop_id,id));
create table suppliers (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null, phone text, gstin text, address text, unique (shop_id,id));
create table locations (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, branch_id uuid not null, rack text not null, shelf text,
  unique (shop_id,id), foreign key (shop_id,branch_id) references branches (shop_id,id));

create table products (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null,
  brand_id uuid, category_id uuid, supplier_id uuid, hsn_code text,
  gst_rate numeric(5,2) not null default 0 check (gst_rate between 0 and 100), price_includes_gst boolean not null default true,
  favourite boolean not null default false, deleted_at timestamptz, created_at timestamptz not null default now(),
  unique (shop_id,id),
  foreign key (shop_id,brand_id) references brands (shop_id,id),
  foreign key (shop_id,category_id) references categories (shop_id,id),
  foreign key (shop_id,supplier_id) references suppliers (shop_id,id));
-- A variant is the sellable thing (size, colour, weight, flavour).
create table variants (
  id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, product_id uuid not null,
  sku text not null, label text not null default '', base_unit text not null check (base_unit in ('piece','g','ml')),
  mrp bigint check (mrp >= 0), purchase_price bigint check (purchase_price >= 0), retail_price bigint not null check (retail_price >= 0),
  wholesale_price bigint check (wholesale_price >= 0), discount bigint not null default 0 check (discount >= 0),
  min_stock numeric(14,3), max_stock numeric(14,3), unique (shop_id,sku), unique (shop_id,id),
  foreign key (shop_id,product_id) references products (shop_id,id));
create table barcodes (shop_id uuid not null references shops, code text not null, variant_id uuid not null,
  primary key (shop_id,code), foreign key (shop_id,variant_id) references variants (shop_id,id));
create table selling_units (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, variant_id uuid not null,
  name text not null, base_quantity numeric(14,3) not null check (base_quantity > 0), price bigint not null check (price >= 0),
  foreign key (shop_id,variant_id) references variants (shop_id,id));
create table product_photos (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, product_id uuid not null,
  storage_path text not null, position int not null default 0, foreign key (shop_id,product_id) references products (shop_id,id));
create table price_history (id bigint generated always as identity primary key, shop_id uuid not null references shops, variant_id uuid not null,
  field text not null, old_value bigint, new_value bigint, changed_by uuid, changed_at timestamptz not null default now(),
  foreign key (shop_id,variant_id) references variants (shop_id,id));
create table batches (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, variant_id uuid not null,
  batch_no text not null, expiry_date date, unit_cost bigint, unique (shop_id,variant_id,batch_no), unique (shop_id,id),
  foreign key (shop_id,variant_id) references variants (shop_id,id));
-- Stock is never stored as an editable number. It is the sum of movements, so offline devices can sync safely.
create table stock_movements (
  id uuid primary key, shop_id uuid not null references shops, branch_id uuid not null, variant_id uuid not null,
  batch_id uuid, location_id uuid, quantity numeric(14,3) not null check (quantity <> 0),
  reason text not null check (reason in ('opening','sale','sale_return','purchase','purchase_return','adjustment','damaged','expired','transfer','count')),
  ref_id uuid, note text, created_by uuid, created_at timestamptz not null default now(),
  foreign key (shop_id,branch_id) references branches (shop_id,id),
  foreign key (shop_id,variant_id) references variants (shop_id,id),
  foreign key (shop_id,batch_id) references batches (shop_id,id),
  foreign key (shop_id,location_id) references locations (shop_id,id));
create view stock_on_hand with (security_invoker = true) as
  select shop_id, branch_id, variant_id, batch_id, sum(quantity) as quantity from stock_movements group by 1,2,3,4;

create table customers (id uuid primary key default gen_random_uuid(), shop_id uuid not null references shops, name text not null, phone text,
  birthday date, membership text, discount_percent numeric(5,2) not null default 0, marketing_consent boolean not null default false, unique (shop_id,id));
create table invoices (
  id uuid primary key,                       -- created on the device: re-sending the same sale cannot duplicate it
  shop_id uuid not null references shops, branch_id uuid not null, invoice_no text not null, customer_id uuid,
  kind text not null default 'sale' check (kind in ('sale','return')), original_invoice_id uuid,
  status text not null default 'final' check (status in ('final','cancelled')),
  subtotal bigint not null, discount bigint not null default 0, gst bigint not null default 0, total bigint not null check (total >= 0),
  cashier_id uuid, created_at timestamptz not null, unique (shop_id,invoice_no), unique (shop_id,id),
  foreign key (shop_id,branch_id) references branches (shop_id,id),
  foreign key (shop_id,customer_id) references customers (shop_id,id),
  foreign key (shop_id,original_invoice_id) references invoices (shop_id,id));
create table invoice_lines (id uuid primary key, shop_id uuid not null references shops, invoice_id uuid not null, variant_id uuid,
  description text not null, quantity numeric(14,3) not null check (quantity > 0), unit_price bigint not null,
  unit_cost bigint,                          -- null = cost unknown, so no profit is calculated for the line
  discount bigint not null default 0, gst_rate numeric(5,2) not null default 0, line_total bigint not null,
  foreign key (shop_id,invoice_id) references invoices (shop_id,id),
  foreign key (shop_id,variant_id) references variants (shop_id,id));
create table purchases (id uuid primary key, shop_id uuid not null references shops, supplier_id uuid not null,
  kind text not null check (kind in ('order','invoice','return')), number text not null, total bigint not null default 0, status text not null, created_at timestamptz not null default now(),
  unique (shop_id,id), foreign key (shop_id,supplier_id) references suppliers (shop_id,id));
create table purchase_lines (id uuid primary key, shop_id uuid not null references shops, purchase_id uuid not null, variant_id uuid not null,
  quantity numeric(14,3) not null check (quantity > 0), unit_cost bigint not null check (unit_cost >= 0),
  foreign key (shop_id,purchase_id) references purchases (shop_id,id), foreign key (shop_id,variant_id) references variants (shop_id,id));
-- All money movements. Outstanding balances are calculated from invoices/purchases minus payments.
create table payments (id uuid primary key, shop_id uuid not null references shops, direction text not null check (direction in ('in','out')),
  method text not null check (method in ('cash','upi','card','bank')), amount bigint not null check (amount > 0),
  invoice_id uuid, purchase_id uuid, customer_id uuid, supplier_id uuid, reference text,
  verified_by text check (verified_by in ('manual','gateway')), created_by uuid, created_at timestamptz not null default now(),
  foreign key (shop_id,invoice_id) references invoices (shop_id,id), foreign key (shop_id,purchase_id) references purchases (shop_id,id),
  foreign key (shop_id,customer_id) references customers (shop_id,id), foreign key (shop_id,supplier_id) references suppliers (shop_id,id));
create table expenses (id uuid primary key, shop_id uuid not null references shops, category text not null, amount bigint not null check (amount > 0), spent_on date not null, note text);
create table shifts (id uuid primary key, shop_id uuid not null references shops, user_id uuid not null, opened_at timestamptz not null, closed_at timestamptz,
  opening_cash bigint not null, counted_cash bigint, foreign key (shop_id,user_id) references staff (shop_id,user_id));
create table audit_log (id bigint generated always as identity primary key, shop_id uuid not null references shops, user_id uuid,
  action text not null, entity text not null, entity_id text, detail jsonb, at timestamptz not null default now());
-- Added in their phases: loyalty, offers, online orders, delivery, feedback, notifications, attendance, checklists.
create index on stock_movements (shop_id, variant_id);
create index on invoices (shop_id, created_at);
