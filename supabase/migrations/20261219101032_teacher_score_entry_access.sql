-- Allow a teacher to read only their own staff profile and assigned class rosters.
create policy "Teachers read own linked staff profile"
on public.staff
for select
to authenticated
using (
  profile_id = (select auth.uid())
  and (select private.is_school_member(school_id))
);

drop policy "Authorized staff read students" on public.students;

create policy "Authorized staff read students"
on public.students
for select
to authenticated
using (
  (select private.has_school_role(
    school_id,
    array['proprietor'::public.school_role, 'principal'::public.school_role,
          'administrator'::public.school_role, 'hr_officer'::public.school_role]
  ))
  or (
    (select private.has_school_role(school_id, array['teacher'::public.school_role]))
    and exists (
      select 1
      from public.teacher_subject_assignments tsa
      join public.class_subjects cs
        on cs.school_id = tsa.school_id and cs.id = tsa.class_subject_id
      join public.staff st
        on st.school_id = tsa.school_id and st.id = tsa.staff_id
      where tsa.school_id = students.school_id
        and cs.class_id = students.class_id
        and st.profile_id = (select auth.uid())
        and st.employment_status = 'active'
    )
  )
);
