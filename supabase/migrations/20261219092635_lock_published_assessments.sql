-- Published assessments must not be deleted, and grade bands may not overlap.
create or replace function private.prevent_published_period_delete()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'published' then
    raise exception 'Published assessments cannot be deleted.';
  end if;
  return old;
end; $$;

create trigger prevent_published_period_delete
  before delete on public.assessment_periods
  for each row execute function private.prevent_published_period_delete();

create or replace function private.validate_grading_band_range()
returns trigger language plpgsql set search_path = '' as $$
begin
  if exists (
    select 1 from public.grading_scale_bands b
    where b.school_id = new.school_id
      and b.grading_scale_id = new.grading_scale_id
      and b.id <> coalesce(new.id, '00000000-0000-0000-0000-000000000000'::uuid)
      and numrange(b.minimum_score, b.maximum_score, '[]')
          && numrange(new.minimum_score, new.maximum_score, '[]')
  ) then
    raise exception 'This percentage range overlaps an existing grade band.';
  end if;
  return new;
end; $$;

create trigger validate_grading_band_range
  before insert or update on public.grading_scale_bands
  for each row execute function private.validate_grading_band_range();

-- Assigned teachers may still read their own subject scores after publication.
drop policy if exists "Assigned teachers read assessment scores" on public.assessment_scores;
create policy "Assigned teachers read assessment scores"
  on public.assessment_scores for select to authenticated using (exists (
    select 1 from public.assessment_components c
    join public.class_subjects cs on cs.school_id=c.school_id and cs.id=c.class_subject_id
    join public.teacher_subject_assignments tsa on tsa.school_id=cs.school_id and tsa.class_subject_id=cs.id
    join public.staff st on st.school_id=tsa.school_id and st.id=tsa.staff_id
    where c.school_id=assessment_scores.school_id
      and c.id=assessment_scores.assessment_component_id
      and st.profile_id=(select auth.uid())
  ));
