-- Transactional current-year/current-term selectors, still subject to RLS.
create or replace function public.set_current_academic_session(target_school uuid, target_session uuid)
returns void language plpgsql security invoker
set search_path = '' as $$
begin
  if not exists (select 1 from public.academic_sessions where id = target_session and school_id = target_school) then
    raise exception 'Academic session not found for this school';
  end if;
  update public.academic_sessions set is_current = false where school_id = target_school and is_current;
  update public.academic_sessions set is_current = true where id = target_session and school_id = target_school;
end;
$$;

create or replace function public.set_current_academic_term(target_school uuid, target_term uuid)
returns void language plpgsql security invoker
set search_path = '' as $$
begin
  if not exists (select 1 from public.academic_terms where id = target_term and school_id = target_school) then
    raise exception 'Academic term not found for this school';
  end if;
  update public.academic_terms set is_current = false where school_id = target_school and is_current;
  update public.academic_terms set is_current = true where id = target_term and school_id = target_school;
end;
$$;

create or replace function private.validate_academic_term_dates()
returns trigger language plpgsql set search_path = '' as $$
declare session_start date; session_end date;
begin
  select starts_on, ends_on into session_start, session_end
  from public.academic_sessions where id = new.academic_session_id and school_id = new.school_id;
  if not found then raise exception 'Academic session does not belong to this school'; end if;
  if new.starts_on is not null and session_start is not null and new.starts_on < session_start then
    raise exception 'Term start date cannot be before the academic session starts';
  end if;
  if new.ends_on is not null and session_end is not null and new.ends_on > session_end then
    raise exception 'Term end date cannot be after the academic session ends';
  end if;
  return new;
end;
$$;
create trigger academic_terms_validate_dates
before insert or update of school_id, academic_session_id, starts_on, ends_on
on public.academic_terms for each row execute function private.validate_academic_term_dates();

revoke all on function public.set_current_academic_session(uuid,uuid) from public, anon;
revoke all on function public.set_current_academic_term(uuid,uuid) from public, anon;
grant execute on function public.set_current_academic_session(uuid,uuid) to authenticated;
grant execute on function public.set_current_academic_term(uuid,uuid) to authenticated;
