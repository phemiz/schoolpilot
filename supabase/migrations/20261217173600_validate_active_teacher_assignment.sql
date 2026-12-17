create or replace function private.validate_teacher_subject_assignment()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $function$
begin
  if not exists (
    select 1
    from public.staff s
    where s.school_id = new.school_id
      and s.id = new.staff_id
      and s.employment_status = 'active'
  ) then
    raise exception using
      errcode = '23514',
      message = 'Only active staff members can be assigned teaching responsibilities.';
  end if;
  return new;
end;
$function$;

revoke all on function private.validate_teacher_subject_assignment() from public, anon, authenticated;

create trigger teacher_subject_assignments_require_active_staff
before insert or update of school_id, staff_id
on public.teacher_subject_assignments
for each row execute function private.validate_teacher_subject_assignment();
