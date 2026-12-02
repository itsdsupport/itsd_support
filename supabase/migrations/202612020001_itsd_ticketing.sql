create extension if not exists pgcrypto;

create sequence if not exists public.itsd_ticket_number_seq;

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null check (char_length(name) between 2 and 80),
  description text not null check (char_length(description) between 2 and 200),
  instructions text not null default '',
  position integer not null default 0,
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_number text not null unique,
  student_id text not null check (char_length(student_id) between 1 and 40),
  service_id uuid references public.services(id) on delete set null,
  service_name text not null,
  status text not null default 'pending' check (status in ('pending', 'done')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create or replace function public.is_itsd_admin()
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

create or replace function public.create_itsd_ticket(p_student_id text, p_service_id uuid)
returns table (
  id uuid,
  ticket_number text,
  student_id text,
  service_id uuid,
  service_name text,
  status text,
  created_at timestamptz
)
language plpgsql
security definer
set search_path = ''
as $$
declare
  selected_service public.services%rowtype;
  new_id uuid := gen_random_uuid();
  new_number text;
  next_ticket_seq bigint;
  clean_student_id text := btrim(p_student_id);
begin
  if clean_student_id is null or char_length(clean_student_id) not between 1 and 40 then
    raise exception 'Enter a valid Student ID number.';
  end if;

  select * into selected_service
  from public.services
  where public.services.id = p_service_id
    and public.services.is_active = true;

  if not found then
    raise exception 'This service is not available.';
  end if;

  next_ticket_seq := nextval('public.itsd_ticket_number_seq');
  new_number := 'ITSD-' || to_char(now() at time zone 'Asia/Manila', 'YYYYMMDD') || '-' ||
    case
      when next_ticket_seq < 100000 then lpad(next_ticket_seq::text, 5, '0')
      else next_ticket_seq::text
    end;

  insert into public.tickets (id, ticket_number, student_id, service_id, service_name)
  values (new_id, new_number, clean_student_id, selected_service.id, selected_service.name);

  return query
    select t.id, t.ticket_number, t.student_id, t.service_id, t.service_name, t.status, t.created_at
    from public.tickets as t
    where t.id = new_id;
end;
$$;

alter table public.services enable row level security;
alter table public.tickets enable row level security;
alter table public.admin_users enable row level security;

drop policy if exists "Services are visible to students and admins" on public.services;
create policy "Services are visible to students and admins"
  on public.services for select
  using (is_active = true or (select public.is_itsd_admin()));

drop policy if exists "Admins can add services" on public.services;
create policy "Admins can add services"
  on public.services for insert
  to authenticated
  with check ((select public.is_itsd_admin()));

drop policy if exists "Admins can edit services" on public.services;
create policy "Admins can edit services"
  on public.services for update
  to authenticated
  using ((select public.is_itsd_admin()))
  with check ((select public.is_itsd_admin()));

drop policy if exists "Admins can delete services" on public.services;
create policy "Admins can delete services"
  on public.services for delete
  to authenticated
  using ((select public.is_itsd_admin()));

drop policy if exists "Admins can view tickets" on public.tickets;
create policy "Admins can view tickets"
  on public.tickets for select
  to authenticated
  using ((select public.is_itsd_admin()));

drop policy if exists "Admins can update tickets" on public.tickets;
create policy "Admins can update tickets"
  on public.tickets for update
  to authenticated
  using ((select public.is_itsd_admin()))
  with check ((select public.is_itsd_admin()));

drop policy if exists "Admins can delete tickets" on public.tickets;
create policy "Admins can delete tickets"
  on public.tickets for delete
  to authenticated
  using ((select public.is_itsd_admin()));

drop policy if exists "Admins can view their own access record" on public.admin_users;
create policy "Admins can view their own access record"
  on public.admin_users for select
  to authenticated
  using (user_id = (select auth.uid()));

revoke all on public.tickets from public, anon, authenticated;
grant select, update, delete on public.tickets to authenticated;
revoke all on public.services from public, anon, authenticated;
grant select on public.services to anon, authenticated;
grant insert, update, delete on public.services to authenticated;
revoke all on public.admin_users from public, anon, authenticated;
grant select on public.admin_users to authenticated;
revoke all on sequence public.itsd_ticket_number_seq from public, anon, authenticated;

revoke all on function public.create_itsd_ticket(text, uuid) from public;
grant execute on function public.create_itsd_ticket(text, uuid) to anon, authenticated;
revoke all on function public.is_itsd_admin() from public;
grant execute on function public.is_itsd_admin() to authenticated;

insert into public.services (slug, name, description, instructions, position, is_active)
values
  ('email-recovery', 'Email Password Reset & Recovery', 'Having trouble accessing your university email? Let’s get you back in.', 'Try these steps first. If you regain access, you can cancel without creating a ticket.', 1, true),
  ('email-activate', 'Email Activate', 'Activate your official student email account.', '', 2, true),
  ('create-email', 'Create New Email', 'Request a new Southwestern University PHINMA email address.', '', 3, true),
  ('sis-reset', 'SIS Password Reset', 'Get back into your Student Information System account.', 'Follow these steps before sending a request. SIS access requires current-semester enrollment.', 4, true),
  ('reid', 'ReID', 'Get help with your ReID account or access.', '', 5, true),
  ('alumni-id', 'Alumni ID', 'Assistance with your alumni identification.', '', 6, true),
  ('admin-signin', 'Admin Sign in', 'Request assistance with an administrator sign-in issue.', '', 7, true)
on conflict (slug) do nothing;

-- After creating the administrator in Supabase Auth, authorize that exact account:
-- insert into public.admin_users (user_id)
-- select id from auth.users where email = 'admin@example.com'
-- on conflict (user_id) do nothing;
