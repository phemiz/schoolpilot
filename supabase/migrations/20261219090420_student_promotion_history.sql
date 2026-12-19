-- Auditable, atomic student progression across academic sessions.
create table public.student_progression_history (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  source_session_id uuid not null,
  target_session_id uuid not null,
  source_class_id uuid not null,
  target_class_id uuid,
  outcome text not null check (outcome in ('promoted','repeated','graduated')),
  notes text check (notes is null or char_length(notes) <= 500),
  performed_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint student_progression_student_fk
    foreign key (school_id, student_id) references public.students(school_id,id),
  constraint student_progression_source_session_fk
    foreign key (school_id, source_session_id) references public.academic_sessions(school_id,id),
  constraint student_progression_target_session_fk
    foreign key (school_id, target_session_id) references public.academic_sessions(school_id,id),
  constraint student_progression_source_class_fk
    foreign key (school_id, source_class_id) references public.classes(school_id,id),
  constraint student_progression_target_class_fk
    foreign key (school_id, target_class_id) references public.classes(school_id,id),
  constraint student_progression_outcome_target_check
    check (
      (outcome = 'graduated' and target_class_id is null and source_session_id = target_session_id)
      or
      (outcome in ('promoted','repeated') and target_class_id is not null and source_session_id <> target_session_id)
    )
);

create unique index student_progression_once_per_target_session
  on public.student_progression_history (school_id, student_id, target_session_id);
create index student_progression_history_student_idx
  on public.student_progression_history (school_id, student_id, created_at desc);

alter table public.student_progression_history enable row level security;

create policy "School administrators read progression history"
on public.student_progression_history for select to authenticated
using (private.has_school_role(school_id, array['proprietor','principal','administrator']::school_role[]));

create policy "School administrators record progression history"
on public.student_progression_history for insert to authenticated
with check (
  performed_by = (select auth.uid())
  and private.has_school_role(school_id, array['proprietor','principal','administrator']::school_role[])
);

grant select, insert on public.student_progression_history to authenticated;

create or replace function public.process_student_progression(
  p_school_id uuid,
  p_student_ids uuid[],
  p_source_session_id uuid,
  p_target_session_id uuid,
  p_target_class_id uuid,
  p_outcome text,
  p_notes text default null
)
returns integer
language plpgsql
security invoker
set search_path = ''
as $function$
declare
  v_user_id uuid := (select auth.uid());
  v_requested integer;
  v_eligible integer;
  v_updated integer;
begin
  if v_user_id is null then
    raise exception 'You must be signed in to process student progression.';
  end if;

  if not private.has_school_role(
    p_school_id,
    array['proprietor','principal','administrator']::public.school_role[]
  ) then
    raise exception 'You are not authorised to process student progression for this school.';
  end if;

  if p_student_ids is null or cardinality(p_student_ids) = 0 then
    raise exception 'Select at least one student.';
  end if;
  if p_outcome not in ('promoted','repeated','graduated') then
    raise exception 'Choose a valid progression outcome.';
  end if;
  if p_notes is not null and char_length(p_notes) > 500 then
    raise exception 'Notes must not exceed 500 characters.';
  end if;

  select count(*) into v_requested from (
    select distinct unnest(p_student_ids) as id
  ) selected;
  if v_requested <> cardinality(p_student_ids) then
    raise exception 'The selected student list contains duplicates.';
  end if;

  if not exists (
    select 1 from public.academic_sessions a
    where a.id = p_source_session_id and a.school_id = p_school_id
  ) or not exists (
    select 1 from public.academic_sessions a
    where a.id = p_target_session_id and a.school_id = p_school_id
  ) then
    raise exception 'The selected academic session is not available in this school.';
  end if;

  if p_outcome = 'graduated' then
    if p_target_class_id is not null or p_source_session_id <> p_target_session_id then
      raise exception 'Graduation must be recorded against the final class session without a destination class.';
    end if;
  else
    if p_target_class_id is null or p_source_session_id = p_target_session_id then
      raise exception 'Choose a destination class in a different academic session.';
    end if;
    if not exists (
      select 1 from public.classes c
      where c.id = p_target_class_id
        and c.school_id = p_school_id
        and c.academic_session_id = p_target_session_id
    ) then
      raise exception 'The destination class does not belong to the selected target session.';
    end if;
  end if;

  perform s.id
  from public.students s
  where s.school_id = p_school_id
    and s.id = any(p_student_ids)
  order by s.id
  for update;

  select count(*) into v_eligible
  from public.students s
  join public.classes c
    on c.id = s.class_id and c.school_id = s.school_id
  where s.school_id = p_school_id
    and s.id = any(p_student_ids)
    and s.status = 'active'
    and c.id is not null
    and c.academic_session_id = p_source_session_id;

  if v_eligible <> v_requested then
    raise exception 'One or more selected students are no longer active in the chosen source class and session. Refresh and try again.';
  end if;

  insert into public.student_progression_history (
    school_id, student_id, source_session_id, target_session_id,
    source_class_id, target_class_id, outcome, notes, performed_by
  )
  select
    s.school_id, s.id, p_source_session_id, p_target_session_id,
    s.class_id, p_target_class_id, p_outcome, nullif(btrim(p_notes),''), v_user_id
  from public.students s
  where s.school_id = p_school_id and s.id = any(p_student_ids);

  update public.students s
  set class_id = p_target_class_id,
      status = case when p_outcome = 'graduated' then 'graduated' else 'active' end,
      updated_at = now()
  where s.school_id = p_school_id and s.id = any(p_student_ids);

  get diagnostics v_updated = row_count;
  if v_updated <> v_requested then
    raise exception 'Not all selected students could be updated. The operation has been cancelled.';
  end if;

  return v_updated;
end;
$function$;

revoke all on function public.process_student_progression(uuid,uuid[],uuid,uuid,uuid,text,text) from public, anon;
grant execute on function public.process_student_progression(uuid,uuid[],uuid,uuid,uuid,text,text) to authenticated;
