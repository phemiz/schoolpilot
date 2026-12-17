drop policy "Academic staff insert student attendance" on public.student_attendance;
create policy "Academic staff insert student attendance" on public.student_attendance
for insert to authenticated with check (
  (select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[]))
  and marked_by = (select auth.uid())
);
drop policy "Academic staff update student attendance" on public.student_attendance;
create policy "Academic staff update student attendance" on public.student_attendance
for update to authenticated
using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[])))
with check (
  (select private.has_school_role(school_id,array['proprietor','principal','administrator','teacher']::public.school_role[]))
  and marked_by = (select auth.uid())
);
drop policy "HR and leaders insert staff attendance" on public.staff_attendance;
create policy "HR and leaders insert staff attendance" on public.staff_attendance
for insert to authenticated with check (
  (select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[]))
  and marked_by = (select auth.uid())
);
drop policy "HR and leaders update staff attendance" on public.staff_attendance;
create policy "HR and leaders update staff attendance" on public.staff_attendance
for update to authenticated
using ((select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[])))
with check (
  (select private.has_school_role(school_id,array['proprietor','principal','administrator','hr_officer']::public.school_role[]))
  and marked_by = (select auth.uid())
);