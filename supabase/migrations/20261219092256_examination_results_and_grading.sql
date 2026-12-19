-- School-scoped examinations, component scores and configurable grading bands.
create table public.grading_scales (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  is_default boolean not null default false,
  created_at timestamptz not null default now(),
  unique (school_id, id),
  unique (school_id, name)
);
create unique index grading_scales_one_default_per_school
  on public.grading_scales(school_id) where is_default;

create table public.grading_scale_bands (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  grading_scale_id uuid not null,
  grade text not null check (char_length(btrim(grade)) between 1 and 8),
  minimum_score numeric(5,2) not null check (minimum_score between 0 and 100),
  maximum_score numeric(5,2) not null check (maximum_score between 0 and 100),
  remark text not null check (char_length(btrim(remark)) between 1 and 120),
  sort_order smallint not null default 0,
  unique (school_id, id),
  unique (school_id, grading_scale_id, grade),
  foreign key (school_id, grading_scale_id)
    references public.grading_scales(school_id, id) on delete cascade,
  check (maximum_score >= minimum_score)
);

create table public.assessment_periods (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  academic_session_id uuid not null,
  academic_term_id uuid not null,
  class_id uuid not null,
  grading_scale_id uuid,
  title text not null check (char_length(btrim(title)) between 2 and 100),
  status text not null default 'draft' check (status in ('draft','published')),
  created_by uuid not null default auth.uid(),
  published_by uuid,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, id),
  foreign key (school_id, academic_session_id)
    references public.academic_sessions(school_id, id) on delete restrict,
  foreign key (school_id, academic_term_id)
    references public.academic_terms(school_id, id) on delete restrict,
  foreign key (school_id, class_id)
    references public.classes(school_id, id) on delete restrict,
  foreign key (school_id, grading_scale_id)
    references public.grading_scales(school_id, id) on delete restrict,
  check ((status = 'draft' and published_at is null and published_by is null)
      or (status = 'published' and published_at is not null and published_by is not null))
);
create index assessment_periods_school_class_idx
  on public.assessment_periods(school_id, class_id, academic_term_id, created_at desc);

create table public.assessment_components (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  assessment_period_id uuid not null,
  class_subject_id uuid not null,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  maximum_score numeric(7,2) not null check (maximum_score > 0 and maximum_score <= 1000),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique (school_id, id),
  unique (school_id, assessment_period_id, class_subject_id, name),
  foreign key (school_id, assessment_period_id)
    references public.assessment_periods(school_id, id) on delete cascade,
  foreign key (school_id, class_subject_id)
    references public.class_subjects(school_id, id) on delete restrict
);
create index assessment_components_period_idx
  on public.assessment_components(school_id, assessment_period_id, sort_order);

create table public.assessment_scores (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null,
  assessment_component_id uuid not null,
  student_id uuid not null,
  score numeric(7,2) not null check (score >= 0),
  notes text,
  entered_by uuid not null default auth.uid(),
  updated_at timestamptz not null default now(),
  unique (school_id, assessment_component_id, student_id),
  foreign key (school_id, assessment_component_id)
    references public.assessment_components(school_id, id) on delete cascade,
  foreign key (school_id, student_id)
    references public.students(school_id, id) on delete cascade
);
create index assessment_scores_student_idx
  on public.assessment_scores(school_id, student_id, assessment_component_id);

create or replace function private.validate_assessment_component()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_period public.assessment_periods%rowtype;
  v_class_subject public.class_subjects%rowtype;
begin
  select * into v_period from public.assessment_periods
    where school_id = new.school_id and id = new.assessment_period_id;
  if not found or v_period.status <> 'draft' then
    raise exception 'Components can only be changed while an assessment is in draft.';
  end if;
  select * into v_class_subject from public.class_subjects
    where school_id = new.school_id and id = new.class_subject_id;
  if not found then raise exception 'The selected class subject does not exist in this school.'; end if;
  if v_class_subject.class_id <> v_period.class_id
     or (v_class_subject.academic_session_id is not null and v_class_subject.academic_session_id <> v_period.academic_session_id) then
    raise exception 'The subject offering does not belong to this assessment class and session.';
  end if;
  return new;
end; $$;
create trigger validate_assessment_component
  before insert or update on public.assessment_components
  for each row execute function private.validate_assessment_component();

create or replace function private.validate_assessment_score()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_component public.assessment_components%rowtype;
  v_period public.assessment_periods%rowtype;
  v_student public.students%rowtype;
begin
  select c.* into v_component from public.assessment_components c
    where c.school_id = new.school_id and c.id = new.assessment_component_id;
  if not found then raise exception 'Assessment component not found.'; end if;
  select p.* into v_period from public.assessment_periods p
    where p.school_id = new.school_id and p.id = v_component.assessment_period_id;
  if v_period.status <> 'draft' then raise exception 'Published assessment scores are locked.'; end if;
  if new.score > v_component.maximum_score then
    raise exception 'Score cannot exceed the component maximum of %.', v_component.maximum_score;
  end if;
  select s.* into v_student from public.students s
    where s.school_id = new.school_id and s.id = new.student_id;
  if not found or v_student.class_id <> v_period.class_id or v_student.status <> 'active' then
    raise exception 'Student must be active and assigned to the assessment class.';
  end if;
  new.updated_at := now();
  return new;
end; $$;
create trigger validate_assessment_score
  before insert or update on public.assessment_scores
  for each row execute function private.validate_assessment_score();

create or replace function private.prevent_published_assessment_mutation()
returns trigger language plpgsql set search_path = '' as $$
declare v_period_id uuid; v_school_id uuid; v_status text;
begin
  if tg_table_name = 'assessment_components' then
    v_period_id := coalesce(new.assessment_period_id, old.assessment_period_id);
    v_school_id := coalesce(new.school_id, old.school_id);
  else
    select assessment_period_id into v_period_id from public.assessment_components
      where school_id = coalesce(new.school_id, old.school_id)
        and id = coalesce(new.assessment_component_id, old.assessment_component_id);
    v_school_id := coalesce(new.school_id, old.school_id);
  end if;
  select status into v_status from public.assessment_periods
    where school_id = v_school_id and id = v_period_id;
  if v_status = 'published' then raise exception 'Published assessments are read-only.'; end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end; $$;
create trigger lock_published_components
  before update or delete on public.assessment_components
  for each row execute function private.prevent_published_assessment_mutation();
create trigger lock_published_scores
  before update or delete on public.assessment_scores
  for each row execute function private.prevent_published_assessment_mutation();

create or replace function private.prevent_published_period_edit()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'published' then raise exception 'Published assessments cannot be edited.'; end if;
  if new.status = 'published' then
    new.published_at := now();
    new.published_by := (select auth.uid());
  end if;
  new.updated_at := now();
  return new;
end; $$;
create trigger prevent_published_period_edit
  before update on public.assessment_periods
  for each row execute function private.prevent_published_period_edit();

create or replace function private.validate_assessment_period()
returns trigger language plpgsql set search_path = '' as $$
declare v_class public.classes%rowtype; v_term public.academic_terms%rowtype;
begin
  select * into v_class from public.classes where school_id=new.school_id and id=new.class_id;
  select * into v_term from public.academic_terms where school_id=new.school_id and id=new.academic_term_id;
  if not found or v_class.academic_session_id is distinct from new.academic_session_id
     or v_term.academic_session_id <> new.academic_session_id then
    raise exception 'Assessment class, term and academic session must match.';
  end if;
  return new;
end; $$;
create trigger validate_assessment_period
  before insert or update on public.assessment_periods
  for each row execute function private.validate_assessment_period();

alter table public.grading_scales enable row level security;
alter table public.grading_scale_bands enable row level security;
alter table public.assessment_periods enable row level security;
alter table public.assessment_components enable row level security;
alter table public.assessment_scores enable row level security;

create policy "Members read grading scales" on public.grading_scales
  for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage grading scales" on public.grading_scales
  for all to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));
create policy "Members read grading bands" on public.grading_scale_bands
  for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage grading bands" on public.grading_scale_bands
  for all to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));

create policy "Members read assessment periods" on public.assessment_periods
  for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage assessment periods" on public.assessment_periods
  for all to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));

create policy "Members read assessment components" on public.assessment_components
  for select to authenticated using ((select private.is_school_member(school_id)));
create policy "School admins manage assessment components" on public.assessment_components
  for all to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));

create policy "School admins read all assessment scores" on public.assessment_scores
  for select to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));
create policy "Assigned teachers read assessment scores" on public.assessment_scores
  for select to authenticated using (exists (
    select 1 from public.assessment_components c
    join public.assessment_periods p on p.school_id=c.school_id and p.id=c.assessment_period_id
    join public.class_subjects cs on cs.school_id=c.school_id and cs.id=c.class_subject_id
    join public.teacher_subject_assignments tsa on tsa.school_id=cs.school_id and tsa.class_subject_id=cs.id
    join public.staff st on st.school_id=tsa.school_id and st.id=tsa.staff_id
    where c.school_id=assessment_scores.school_id and c.id=assessment_scores.assessment_component_id
      and st.profile_id=(select auth.uid()) and p.status='draft'
  ));
create policy "School admins manage assessment scores" on public.assessment_scores
  for all to authenticated using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));
create policy "Assigned teachers enter assessment scores" on public.assessment_scores
  for insert to authenticated with check (exists (
    select 1 from public.assessment_components c
    join public.assessment_periods p on p.school_id=c.school_id and p.id=c.assessment_period_id
    join public.class_subjects cs on cs.school_id=c.school_id and cs.id=c.class_subject_id
    join public.teacher_subject_assignments tsa on tsa.school_id=cs.school_id and tsa.class_subject_id=cs.id
    join public.staff st on st.school_id=tsa.school_id and st.id=tsa.staff_id
    where c.school_id=assessment_scores.school_id and c.id=assessment_scores.assessment_component_id
      and st.profile_id=(select auth.uid()) and p.status='draft'
  ));
create policy "Assigned teachers update assessment scores" on public.assessment_scores
  for update to authenticated using (exists (
    select 1 from public.assessment_components c
    join public.assessment_periods p on p.school_id=c.school_id and p.id=c.assessment_period_id
    join public.class_subjects cs on cs.school_id=c.school_id and cs.id=c.class_subject_id
    join public.teacher_subject_assignments tsa on tsa.school_id=cs.school_id and tsa.class_subject_id=cs.id
    join public.staff st on st.school_id=tsa.school_id and st.id=tsa.staff_id
    where c.school_id=assessment_scores.school_id and c.id=assessment_scores.assessment_component_id
      and st.profile_id=(select auth.uid()) and p.status='draft'
  )) with check (exists (
    select 1 from public.assessment_components c
    join public.assessment_periods p on p.school_id=c.school_id and p.id=c.assessment_period_id
    join public.class_subjects cs on cs.school_id=c.school_id and cs.id=c.class_subject_id
    join public.teacher_subject_assignments tsa on tsa.school_id=cs.school_id and tsa.class_subject_id=cs.id
    join public.staff st on st.school_id=tsa.school_id and st.id=tsa.staff_id
    where c.school_id=assessment_scores.school_id and c.id=assessment_scores.assessment_component_id
      and st.profile_id=(select auth.uid()) and p.status='draft'
  ));

revoke all on public.grading_scales, public.grading_scale_bands, public.assessment_periods,
  public.assessment_components, public.assessment_scores from anon, authenticated;
grant select, insert, update, delete on public.grading_scales, public.grading_scale_bands,
  public.assessment_periods, public.assessment_components, public.assessment_scores to authenticated;
comment on table public.assessment_scores is
  'School-scoped student assessment scores; draft scores are editable only by school admins and assigned teachers.';
