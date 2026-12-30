create extension if not exists pgcrypto;

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  approved_at timestamptz not null default now(),
  approved_by uuid references auth.users (id) on delete set null
);

create table if not exists public.catalogue_items (
  id uuid primary key default gen_random_uuid(),
  item_type text not null check (item_type in ('material', 'service')),
  name text not null check (char_length(name) between 2 and 100),
  description text check (description is null or char_length(description) <= 500),
  sort_order integer not null default 0 check (sort_order between 0 and 10000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint catalogue_name_unique unique (item_type, name),
  constraint catalogue_no_prohibited_products check (
    name !~* '(cement|steel|bricks?)'
    and coalesce(description, '') !~* '(cement|steel|bricks?)'
  )
);

create table if not exists public.customer_enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  phone text not null check (phone ~ '^\+?[0-9]{7,15}$'),
  email text check (email is null or char_length(email) <= 254),
  location text not null check (char_length(location) between 2 and 200),
  item_id uuid references public.catalogue_items (id) on delete set null,
  item_name text not null check (char_length(item_name) between 2 and 100),
  item_type text not null check (item_type in ('material', 'service')),
  quantity text check (quantity is null or char_length(quantity) <= 100),
  details text check (details is null or char_length(details) <= 2000),
  privacy_consent boolean not null default false,
  privacy_consent_at timestamptz,
  privacy_notice_version text,
  status text not null default 'new' check (status in ('new', 'contacted', 'quoted', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.customer_enquiries
  add column if not exists privacy_consent boolean not null default false,
  add column if not exists privacy_consent_at timestamptz,
  add column if not exists privacy_notice_version text;

create index if not exists catalogue_active_order_idx
  on public.catalogue_items (is_active, item_type, sort_order, name);
create index if not exists enquiries_created_idx
  on public.customer_enquiries (created_at desc);
create index if not exists enquiries_status_created_idx
  on public.customer_enquiries (status, created_at desc);
create index if not exists enquiries_phone_created_idx
  on public.customer_enquiries (phone, created_at desc);

create or replace function public.is_approved_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

create or replace view public.admin_dashboard_summary
with (security_invoker = true)
as
select
  count(*)::bigint as total_enquiries,
  count(*) filter (where status = 'new')::bigint as new_enquiries,
  count(*) filter (where status = 'confirmed')::bigint as confirmed_work,
  count(distinct phone)::bigint as total_customers
from public.customer_enquiries
where (select public.is_approved_admin());

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists catalogue_items_updated_at on public.catalogue_items;
create trigger catalogue_items_updated_at
  before update on public.catalogue_items
  for each row execute function public.set_updated_at();
drop trigger if exists customer_enquiries_updated_at on public.customer_enquiries;
create trigger customer_enquiries_updated_at
  before update on public.customer_enquiries
  for each row execute function public.set_updated_at();

alter table public.admin_users enable row level security;
alter table public.catalogue_items enable row level security;
alter table public.customer_enquiries enable row level security;

drop policy if exists "Admins can read own approval" on public.admin_users;
create policy "Admins can read own approval"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Public can view active catalogue" on public.catalogue_items;
create policy "Public can view active catalogue"
  on public.catalogue_items for select to anon, authenticated
  using (is_active or (select public.is_approved_admin()));
drop policy if exists "Approved admins manage catalogue" on public.catalogue_items;
create policy "Approved admins manage catalogue"
  on public.catalogue_items for all to authenticated
  using ((select public.is_approved_admin()))
  with check ((select public.is_approved_admin()));

drop policy if exists "Approved admins read enquiries" on public.customer_enquiries;
create policy "Approved admins read enquiries"
  on public.customer_enquiries for select to authenticated
  using ((select public.is_approved_admin()));
drop policy if exists "Approved admins update enquiries" on public.customer_enquiries;
create policy "Approved admins update enquiries"
  on public.customer_enquiries for update to authenticated
  using ((select public.is_approved_admin()))
  with check ((select public.is_approved_admin()));

revoke all on public.admin_users from anon, authenticated;
grant select on public.admin_users to authenticated;
revoke all on public.catalogue_items from anon, authenticated;
grant select on public.catalogue_items to anon, authenticated;
grant insert, update, delete on public.catalogue_items to authenticated;
revoke all on public.customer_enquiries from anon, authenticated;
grant select, update on public.customer_enquiries to authenticated;
revoke all on public.admin_dashboard_summary from anon, authenticated;
grant select on public.admin_dashboard_summary to authenticated;
grant execute on function public.is_approved_admin() to anon, authenticated;

insert into public.catalogue_items (item_type, name, description, sort_order)
values
  ('material', 'River sand', 'Naturally sourced sand for construction and site requirements.', 1),
  ('material', 'M-sand', 'Manufactured sand for dependable construction use.', 2),
  ('material', 'P-sand', 'Plastering sand for smooth finishing work.', 3),
  ('material', 'Jelly / blue metal', 'Blue metal aggregate available for project requirements.', 4),
  ('material', 'Savudu', 'Savudu soil for approved filling and site work.', 5),
  ('material', 'Rubble', 'Rubble for groundwork and site requirements.', 6),
  ('material', 'Sand', 'Construction sand for general project requirements.', 7),
  ('service', 'Demolition', 'Site demolition support coordinated for your project.', 1),
  ('service', 'Land cleaning', 'Land and site cleaning before the next stage of work.', 2),
  ('service', 'Land filling', 'Land filling and site preparation services.', 3),
  ('service', 'Road milling', 'Road milling service for resurfacing and site works.', 4),
  ('service', 'Material transportation', 'Reliable material transportation to your project location.', 5)
on conflict (item_type, name) do nothing;
