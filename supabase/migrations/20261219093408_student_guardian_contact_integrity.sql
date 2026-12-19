-- Correct email validation and maintain guardian contact timestamps.
alter table public.student_guardians
  drop constraint if exists student_guardians_email_check;

alter table public.student_guardians
  add constraint student_guardians_email_check
  check (
    email is null
    or email = ''
    or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$'
  );

create or replace function private.set_student_guardian_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

revoke all on function private.set_student_guardian_updated_at() from public, anon, authenticated;

drop trigger if exists student_guardians_set_updated_at on public.student_guardians;
create trigger student_guardians_set_updated_at
before update on public.student_guardians
for each row execute function private.set_student_guardian_updated_at();
