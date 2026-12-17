-- Selecting a current term also selects its parent academic year.
create or replace function public.set_current_academic_term(target_school uuid, target_term uuid)
returns void language plpgsql security invoker
set search_path = '' as $$
declare
  target_session uuid;
begin
  select academic_session_id into target_session
  from public.academic_terms
  where id = target_term and school_id = target_school;

  if target_session is null then
    raise exception 'Academic term not found for this school';
  end if;

  update public.academic_sessions set is_current = false
  where school_id = target_school and is_current;
  update public.academic_sessions set is_current = true
  where id = target_session and school_id = target_school;

  update public.academic_terms set is_current = false
  where school_id = target_school and is_current;
  update public.academic_terms set is_current = true
  where id = target_term and school_id = target_school;
end;
$$;
