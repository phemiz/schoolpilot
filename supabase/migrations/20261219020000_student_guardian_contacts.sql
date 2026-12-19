-- Store guardian and emergency contact details separately from the general student register.
-- Access is restricted to proprietor, principal and administrator roles.
create table public.student_guardians (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  student_id uuid not null,
  full_name text not null check (char_length(btrim(full_name)) between 2 and 120),
  relationship text not null check (char_length(btrim(relationship)) between 2 and 40),
  phone text not null check (char_length(btrim(phone)) between 7 and 30),
  email text,
  is_primary boolean not null default false,
  is_emergency_contact boolean not null default false,
  is_pickup_authorized boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint student_guardians_school_student_fkey
    foreign key (school_id, student_id)
    references public.students (school_id, id) on delete cascade,
  constraint student_guardians_email_check
    check (email is null or email = '' or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\\.[A-Z]{2,}$')
);

create index student_guardians_school_student_idx
  on public.student_guardians (school_id, student_id);

create unique index student_guardians_one_primary_per_student
  on public.student_guardians (school_id, student_id)
  where is_primary = true;

alter table public.student_guardians enable row level security;

create policy "School administrators manage guardian contacts"
  on public.student_guardians
  for all
  to authenticated
  using (
    (select private.has_school_role(
      student_guardians.school_id,
      array['proprietor'::school_role, 'principal'::school_role, 'administrator'::school_role]
    ))
  )
  with check (
    (select private.has_school_role(
      student_guardians.school_id,
      array['proprietor'::school_role, 'principal'::school_role, 'administrator'::school_role]
    ))
  );

grant select, insert, update, delete on public.student_guardians to authenticated;
