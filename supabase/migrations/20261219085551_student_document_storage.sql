-- Private, school-scoped student document storage.
create table public.student_documents (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  student_id uuid not null,
  category text not null check (category in ('passport_photo','birth_certificate','previous_school_record','transfer_certificate','other')),
  original_name text not null check (char_length(btrim(original_name)) between 1 and 255),
  storage_path text not null unique,
  mime_type text not null check (mime_type in ('application/pdf','image/jpeg','image/png','image/webp')),
  file_size bigint not null check (file_size > 0 and file_size <= 5242880),
  notes text check (notes is null or char_length(notes) <= 500),
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  constraint student_documents_student_school_fk
    foreign key (school_id, student_id)
    references public.students(school_id, id) on delete cascade,
  constraint student_documents_storage_path_check
    check (storage_path like school_id::text || '/' || student_id::text || '/%')
);

create index student_documents_student_created_idx
  on public.student_documents (school_id, student_id, created_at desc);

alter table public.student_documents enable row level security;

create policy "School administrators read student documents"
on public.student_documents for select to authenticated
using (private.has_school_role(school_id, array['proprietor','principal','administrator']::school_role[]));

create policy "School administrators add student documents"
on public.student_documents for insert to authenticated
with check (
  uploaded_by = (select auth.uid())
  and private.has_school_role(school_id, array['proprietor','principal','administrator']::school_role[])
);

create policy "School administrators delete student documents"
on public.student_documents for delete to authenticated
using (private.has_school_role(school_id, array['proprietor','principal','administrator']::school_role[]));

grant select, insert, delete on public.student_documents to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'student-documents',
  'student-documents',
  false,
  5242880,
  array['application/pdf','image/jpeg','image/png','image/webp']
);

create policy "School admins upload student documents"
on storage.objects for insert to authenticated
with check (
  bucket_id = 'student-documents'
  and exists (
    select 1 from public.students s
    where s.id::text = (storage.foldername(name))[2]
      and s.school_id::text = (storage.foldername(name))[1]
      and private.has_school_role(s.school_id, array['proprietor','principal','administrator']::school_role[])
  )
);

create policy "School admins read student documents"
on storage.objects for select to authenticated
using (
  bucket_id = 'student-documents'
  and exists (
    select 1 from public.students s
    where s.id::text = (storage.foldername(name))[2]
      and s.school_id::text = (storage.foldername(name))[1]
      and private.has_school_role(s.school_id, array['proprietor','principal','administrator']::school_role[])
  )
);

create policy "School admins delete student documents"
on storage.objects for delete to authenticated
using (
  bucket_id = 'student-documents'
  and exists (
    select 1 from public.students s
    where s.id::text = (storage.foldername(name))[2]
      and s.school_id::text = (storage.foldername(name))[1]
      and private.has_school_role(s.school_id, array['proprietor','principal','administrator']::school_role[])
  )
);
