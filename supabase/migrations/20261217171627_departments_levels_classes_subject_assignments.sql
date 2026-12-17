-- School-defined academic departments and education levels.
create table public.academic_departments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 100),
  code text check (code is null or char_length(btrim(code)) between 1 and 20),
  description text,
  created_at timestamptz not null default now(),
  unique (school_id,id)
);
create unique index academic_departments_name_uq on public.academic_departments(school_id, lower(btrim(name)));
create unique index academic_departments_code_uq on public.academic_departments(school_id, lower(btrim(code))) where code is not null;

create table public.education_levels (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 100),
  code text check (code is null or char_length(btrim(code)) between 1 and 20),
  sort_order integer not null default 0 check (sort_order between 0 and 999),
  created_at timestamptz not null default now(),
  unique (school_id,id)
);
create unique index education_levels_name_uq on public.education_levels(school_id, lower(btrim(name)));
create unique index education_levels_code_uq on public.education_levels(school_id, lower(btrim(code))) where code is not null;

alter table public.classes
  add column education_level_id uuid,
  add column department_id uuid,
  add constraint classes_education_level_school_fk foreign key (school_id,education_level_id) references public.education_levels(school_id,id),
  add constraint classes_department_school_fk foreign key (school_id,department_id) references public.academic_departments(school_id,id);
create index classes_education_level_idx on public.classes(school_id,education_level_id);
create index classes_department_idx on public.classes(school_id,department_id);

create table public.class_subjects (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  class_id uuid not null,
  subject_id uuid not null,
  academic_session_id uuid,
  created_at timestamptz not null default now(),
  unique (school_id,id),
  unique (school_id,class_id,subject_id),
  foreign key (school_id,class_id) references public.classes(school_id,id) on delete cascade,
  foreign key (school_id,subject_id) references public.subjects(school_id,id) on delete cascade,
  foreign key (school_id,academic_session_id) references public.academic_sessions(school_id,id) on delete cascade
);
create index class_subjects_subject_idx on public.class_subjects(school_id,subject_id);
create index class_subjects_session_idx on public.class_subjects(school_id,academic_session_id);

alter table public.academic_departments enable row level security;
alter table public.education_levels enable row level security;
alter table public.class_subjects enable row level security;
create policy "Members read academic departments" on public.academic_departments for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage academic departments" on public.academic_departments for all to authenticated
 using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
 with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));
create policy "Members read education levels" on public.education_levels for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage education levels" on public.education_levels for all to authenticated
 using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
 with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));
create policy "Members read class subject assignments" on public.class_subjects for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage class subject assignments" on public.class_subjects for all to authenticated
 using ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])))
 with check ((select private.has_school_role(school_id,array['proprietor','principal','administrator']::public.school_role[])));
revoke all on public.academic_departments,public.education_levels,public.class_subjects from anon,authenticated;
grant select,insert,update,delete on public.academic_departments,public.education_levels,public.class_subjects to authenticated;
