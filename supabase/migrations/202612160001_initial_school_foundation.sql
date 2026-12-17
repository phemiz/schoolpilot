-- SchoolPilot NG — foundational multi-tenant schema.
-- Apply only to the dedicated SchoolPilot NG Supabase project after review.
create extension if not exists pgcrypto;
create schema if not exists private;
revoke all on schema private from public, anon, authenticated;
grant usage on schema private to authenticated;

create type public.school_role as enum (
  'proprietor','principal','administrator','bursar','teacher','parent','student','hr_officer'
);
create type public.membership_status as enum ('invited','active','suspended');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  phone text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.schools (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 160),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  email text,
  phone text,
  country_code text not null default 'NG',
  timezone text not null default 'Africa/Lagos',
  status text not null default 'trial' check (status in ('trial','active','suspended')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.school_memberships (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role public.school_role not null,
  status public.membership_status not null default 'active',
  created_at timestamptz not null default now(),
  unique (school_id,user_id)
);
create index school_memberships_user_idx on public.school_memberships(user_id,status);
create index school_memberships_school_idx on public.school_memberships(school_id,status);

create table public.branches (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  address text,
  created_at timestamptz not null default now(),
  unique (school_id,id)
);

create table public.academic_sessions (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  unique (school_id,id),
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create unique index academic_sessions_one_current_per_school
  on public.academic_sessions(school_id) where is_current;

create table public.classes (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  branch_id uuid,
  academic_session_id uuid,
  name text not null,
  level text,
  created_at timestamptz not null default now(),
  unique (school_id,id),
  foreign key (school_id,branch_id) references public.branches(school_id,id),
  foreign key (school_id,academic_session_id) references public.academic_sessions(school_id,id)
);

create table public.subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null,
  code text,
  created_at timestamptz not null default now(),
  unique (school_id,id)
);

create table public.students (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  branch_id uuid,
  class_id uuid,
  admission_number text not null,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  status text not null default 'active' check (status in ('active','withdrawn','graduated','suspended')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id,id),
  unique (school_id,admission_number),
  foreign key (school_id,branch_id) references public.branches(school_id,id),
  foreign key (school_id,class_id) references public.classes(school_id,id)
);

create table public.staff (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  branch_id uuid,
  profile_id uuid references public.profiles(id) on delete set null,
  staff_number text not null,
  first_name text not null,
  last_name text not null,
  job_title text,
  employment_status text not null default 'active' check (employment_status in ('active','on_leave','inactive')),
  created_at timestamptz not null default now(),
  unique (school_id,id),
  unique (school_id,staff_number),
  foreign key (school_id,branch_id) references public.branches(school_id,id)
);

-- These SECURITY DEFINER helpers live in a non-exposed schema and are only
-- executable by authenticated users for RLS evaluation.
create or replace function private.is_school_member(target_school uuid)
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.school_memberships m
    where m.school_id = target_school and m.user_id = (select auth.uid())
      and m.status = 'active'
  );
$$;

create or replace function private.has_school_role(target_school uuid, allowed_roles public.school_role[])
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists (
    select 1 from public.school_memberships m
    where m.school_id = target_school and m.user_id = (select auth.uid())
      and m.status = 'active' and m.role = any(allowed_roles)
  );
$$;
revoke all on function private.is_school_member(uuid) from public, anon;
revoke all on function private.has_school_role(uuid,public.school_role[]) from public, anon;
grant execute on function private.is_school_member(uuid) to authenticated;
grant execute on function private.has_school_role(uuid,public.school_role[]) to authenticated;

-- Profile creation from Auth is handled by a private trigger function.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.profiles(id,full_name)
  values (new.id, nullif(new.raw_user_meta_data->>'full_name',''))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function private.handle_new_user() from public, anon, authenticated;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();

-- The owner membership is created atomically when a school row is inserted.
create or replace function private.handle_new_school_owner()
returns trigger language plpgsql security definer
set search_path = '' as $$
begin
  insert into public.school_memberships(school_id,user_id,role,status)
  values (new.id,new.created_by,'proprietor','active');
  return new;
end;
$$;
revoke all on function private.handle_new_school_owner() from public, anon, authenticated;
create trigger on_school_created
  after insert on public.schools
  for each row execute function private.handle_new_school_owner();

alter table public.profiles enable row level security;
alter table public.schools enable row level security;
alter table public.school_memberships enable row level security;
alter table public.branches enable row level security;
alter table public.academic_sessions enable row level security;
alter table public.classes enable row level security;
alter table public.subjects enable row level security;
alter table public.students enable row level security;
alter table public.staff enable row level security;

create policy "Users read own profile" on public.profiles for select to authenticated
  using (id = (select auth.uid()));
create policy "Users update own profile" on public.profiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

create policy "Members read their schools" on public.schools for select to authenticated
  using ((select private.is_school_member(id)));
create policy "Authenticated users create own school" on public.schools for insert to authenticated
  with check (created_by = (select auth.uid()));
create policy "School leaders update school" on public.schools for update to authenticated
  using ((select private.has_school_role(id,array['proprietor','principal']::public.school_role[])))
  with check ((select private.has_school_role(id,array['proprietor','principal']::public.school_role[])));

create policy "Members read memberships" on public.school_memberships for select to authenticated
  using (user_id = (select auth.uid()) or (select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

create policy "Members read branches" on public.branches for select to authenticated
  using ((select private.is_school_member(school_id)));
create policy "School admins manage branches" on public.branches for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));

create policy "Members read sessions" on public.academic_sessions for select to authenticated
  using ((select private.is_school_member(school_id)));
create policy "School admins manage sessions" on public.academic_sessions for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));

create policy "Members read classes" on public.classes for select to authenticated
  using ((select private.is_school_member(school_id)));
create policy "Academic leaders manage classes" on public.classes for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[])));

create policy "Members read subjects" on public.subjects for select to authenticated
  using ((select private.is_school_member(school_id)));
create policy "Academic leaders manage subjects" on public.subjects for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[])));

create policy "Authorized staff read students" on public.students for select to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher','hr_officer']::public.school_role[])));
create policy "School admins manage students" on public.students for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));

create policy "Authorized users read staff" on public.staff for select to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[])));
create policy "School leaders manage staff" on public.staff for all to authenticated
  using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[])))
  with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

-- Explicit grants complement RLS; these grants do not bypass the policies.
revoke all on public.profiles,public.schools,public.school_memberships,public.branches,
  public.academic_sessions,public.classes,public.subjects,public.students,public.staff
  from anon,authenticated;
grant select,update on public.profiles to authenticated;
grant select,insert,update on public.schools to authenticated;
grant select on public.school_memberships to authenticated;
grant select,insert,update,delete on public.branches,public.academic_sessions,
  public.classes,public.subjects,public.students,public.staff to authenticated;
