drop policy if exists "School leaders and HR manage teacher subject assignments"
on public.teacher_subject_assignments;

create policy "School leaders and HR insert teacher subject assignments"
on public.teacher_subject_assignments
for insert to authenticated
with check (
  (select private.has_school_role(
    school_id,
    array['proprietor'::public.school_role, 'principal'::public.school_role,
          'administrator'::public.school_role, 'hr_officer'::public.school_role]
  ))
);

create policy "School leaders and HR update teacher subject assignments"
on public.teacher_subject_assignments
for update to authenticated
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

create policy "School leaders and HR delete teacher subject assignments"
on public.teacher_subject_assignments
for delete to authenticated
using (
  (select private.has_school_role(
    school_id,
    array['proprietor'::public.school_role, 'principal'::public.school_role,
          'administrator'::public.school_role, 'hr_officer'::public.school_role]
  ))
);
