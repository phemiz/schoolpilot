create table public.teacher_subject_assignments (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id uuid not null,
  class_subject_id uuid not null,
  created_at timestamptz not null default now(),
  constraint teacher_subject_assignments_school_id_id_key unique (school_id, id),
  constraint teacher_subject_assignments_school_staff_subject_key unique (school_id, staff_id, class_subject_id),
  constraint teacher_subject_assignments_school_staff_fkey
    foreign key (school_id, staff_id)
    references public.staff (school_id, id) on delete cascade,
  constraint teacher_subject_assignments_school_class_subject_fkey
    foreign key (school_id, class_subject_id)
    references public.class_subjects (school_id, id) on delete cascade
);

create index teacher_subject_assignments_school_staff_idx
  on public.teacher_subject_assignments (school_id, staff_id);
create index teacher_subject_assignments_school_class_subject_idx
  on public.teacher_subject_assignments (school_id, class_subject_id);

alter table public.teacher_subject_assignments enable row level security;

create policy "School members read teacher subject assignments"
on public.teacher_subject_assignments
for select
to authenticated
using ((select private.is_school_member(school_id)));

create policy "School leaders and HR manage teacher subject assignments"
on public.teacher_subject_assignments
for all
to authenticated
using (
  (select private.has_school_role(
    school_id,
    array['proprietor'::public.school_role, 'principal'::public.school_role,
          'administrator'::public.school_role, 'hr_officer'::public.school_role]
  ))
)
with check (
  (select private.has_school_role(
    school_id,
    array['proprietor'::public.school_role, 'principal'::public.school_role,
          'administrator'::public.school_role, 'hr_officer'::public.school_role]
  ))
);

grant select, insert, update, delete on public.teacher_subject_assignments to authenticated;

comment on table public.teacher_subject_assignments is
  'Links school staff records to class-subject offerings within the same school.';
