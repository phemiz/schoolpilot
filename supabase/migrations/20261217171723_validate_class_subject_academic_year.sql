create or replace function private.validate_class_subject_session()
returns trigger language plpgsql set search_path = '' as $$
declare class_session uuid;
begin
  select academic_session_id into class_session from public.classes
  where id = new.class_id and school_id = new.school_id;
  if not found then raise exception 'Class does not belong to this school'; end if;
  if class_session is not null then
    if new.academic_session_id is null then new.academic_session_id := class_session;
    elsif new.academic_session_id <> class_session then
      raise exception 'Subject assignment academic year must match the class academic year';
    end if;
  end if;
  return new;
end;
$$;
create trigger class_subjects_validate_session
before insert or update of school_id,class_id,academic_session_id on public.class_subjects
for each row execute function private.validate_class_subject_session();
revoke all on function private.validate_class_subject_session() from public, anon, authenticated;
