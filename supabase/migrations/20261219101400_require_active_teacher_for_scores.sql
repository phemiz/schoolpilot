-- Revoke assessment score visibility and write access from inactive assigned staff.
drop policy "Assigned teachers read assessment scores" on public.assessment_scores;
create policy "Assigned teachers read assessment scores"
on public.assessment_scores
for select
to authenticated
using (exists (
  select 1
  from public.assessment_components c
  join public.class_subjects cs
    on cs.school_id = c.school_id and cs.id = c.class_subject_id
  join public.teacher_subject_assignments tsa
    on tsa.school_id = cs.school_id and tsa.class_subject_id = cs.id
  join public.staff st
    on st.school_id = tsa.school_id and st.id = tsa.staff_id
  where c.school_id = assessment_scores.school_id
    and c.id = assessment_scores.assessment_component_id
    and st.profile_id = (select auth.uid())
    and st.employment_status = 'active'
));

drop policy "Assigned teachers enter assessment scores" on public.assessment_scores;
create policy "Assigned teachers enter assessment scores"
on public.assessment_scores
for insert
to authenticated
with check (exists (
  select 1
  from public.assessment_components c
  join public.assessment_periods p
    on p.school_id = c.school_id and p.id = c.assessment_period_id
  join public.class_subjects cs
    on cs.school_id = c.school_id and cs.id = c.class_subject_id
  join public.teacher_subject_assignments tsa
    on tsa.school_id = cs.school_id and tsa.class_subject_id = cs.id
  join public.staff st
    on st.school_id = tsa.school_id and st.id = tsa.staff_id
  where c.school_id = assessment_scores.school_id
    and c.id = assessment_scores.assessment_component_id
    and st.profile_id = (select auth.uid())
    and st.employment_status = 'active'
    and p.status = 'draft'
));

drop policy "Assigned teachers update assessment scores" on public.assessment_scores;
create policy "Assigned teachers update assessment scores"
on public.assessment_scores
for update
to authenticated
using (exists (
  select 1
  from public.assessment_components c
  join public.assessment_periods p
    on p.school_id = c.school_id and p.id = c.assessment_period_id
  join public.class_subjects cs
    on cs.school_id = c.school_id and cs.id = c.class_subject_id
  join public.teacher_subject_assignments tsa
    on tsa.school_id = cs.school_id and tsa.class_subject_id = cs.id
  join public.staff st
    on st.school_id = tsa.school_id and st.id = tsa.staff_id
  where c.school_id = assessment_scores.school_id
    and c.id = assessment_scores.assessment_component_id
    and st.profile_id = (select auth.uid())
    and st.employment_status = 'active'
    and p.status = 'draft'
))
with check (exists (
  select 1
  from public.assessment_components c
  join public.assessment_periods p
    on p.school_id = c.school_id and p.id = c.assessment_period_id
  join public.class_subjects cs
    on cs.school_id = c.school_id and cs.id = c.class_subject_id
  join public.teacher_subject_assignments tsa
    on tsa.school_id = cs.school_id and tsa.class_subject_id = cs.id
  join public.staff st
    on st.school_id = tsa.school_id and st.id = tsa.staff_id
  where c.school_id = assessment_scores.school_id
    and c.id = assessment_scores.assessment_component_id
    and st.profile_id = (select auth.uid())
    and st.employment_status = 'active'
    and p.status = 'draft'
));
