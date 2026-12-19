-- Use a bracketed literal dot to avoid SQL/regex backslash ambiguity.
alter table public.student_guardians
  drop constraint if exists student_guardians_email_check;

alter table public.student_guardians
  add constraint student_guardians_email_check
  check (
    email is null
    or email = ''
    or email ~* '^[A-Z0-9._%+-]+@[A-Z0-9.-]+[.][A-Z]{2,}$'
  );
