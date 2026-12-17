-- SchoolPilot NG — school-scoped attendance registers.
-- Student attendance is recorded once per student per school day.
-- Staff attendance is recorded once per staff member per school day.

create table public.student_attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  class_id uuid,
  attendance_date date not null default (timezone('Africa/Lagos', now())::date),
  status text not null check (status in ('present','absent','late','excused')),
  notes text check (notes is null or char_length(notes) <= 500),
  marked_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (school_id, student_id, attendance_date),
  foreign key (school_id, student_id) references public.students(school_id,id) on delete cascade,
  foreign key (school_id, class_id) references public.classes(school_id,id)
);

create index student_attendance_school_date_idx
  on public.student_attendance(school_id, attendance_date desc);
create index student_attendance_school_class_date_idx
  on public.student_attendance(school_id, class_id, attendance_date desc);

create table public.staff_attendance (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id uuid not null,
  attendance_date date not null default (timezone('Africa/Lagos', now())::date),
  status text not null check (status in ('present','absent','late','excused')),
  check_in_at timestamptz,
  check_out_at timestamptz,
  notes text check (notes is null or char_length(notes) <= 500),
  marked_by uuid not null default auth.uid() references public.profiles(id),
  created_at timestamptz not null default now(),
  unique (school_id, staff_id, attendance_date),
  foreign key (school_id, staff_id) references public.staff(school_id,id) on delete cascade,
  check (check_out_at is null or check_in_at is not null),
  check (check_out_at is null or check_out_at >= check_in_at)
);

create index staff_attendance_school_date_idx
  on public.staff_attendance(school_id, attendance_date desc);

alter table public.student_attendance enable row level security;
alter table public.staff_attendance enable row level security;

-- Student registers: school leadership and teachers may view and mark attendance.
create policy "Authorised school roles read student attendance"
  on public.student_attendance for select to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','teacher']::public.school_role[])));

create policy "Academic staff insert student attendance"
  on public.student_attendance for insert to authenticated
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','teacher']::public.school_role[])));

create policy "Academic staff update student attendance"
  on public.student_attendance for update to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','teacher']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','teacher']::public.school_role[])));

create policy "School leaders delete student attendance"
  on public.student_attendance for delete to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));

-- Staff registers: leadership and HR can view and manage attendance.
create policy "Authorised school roles read staff attendance"
  on public.staff_attendance for select to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

create policy "HR and leaders insert staff attendance"
  on public.staff_attendance for insert to authenticated
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

create policy "HR and leaders update staff attendance"
  on public.staff_attendance for update to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','hr_officer']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

create policy "HR and leaders delete staff attendance"
  on public.staff_attendance for delete to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator','hr_officer']::public.school_role[])));

revoke all on public.student_attendance, public.staff_attendance from anon, authenticated;
grant select, insert, update, delete on public.student_attendance, public.staff_attendance to authenticated;
