-- Academic terms scoped to an existing school academic session.
create table public.academic_terms (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  academic_session_id uuid not null,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  term_number smallint not null check (term_number between 1 and 6),
  starts_on date,
  ends_on date,
  is_current boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (school_id, id),
  unique (school_id, academic_session_id, term_number),
  unique (school_id, academic_session_id, name),
  foreign key (school_id, academic_session_id)
    references public.academic_sessions(school_id, id) on delete cascade,
  check (ends_on is null or starts_on is null or ends_on >= starts_on)
);
create index academic_terms_session_idx
  on public.academic_terms(school_id, academic_session_id, term_number);
create unique index academic_terms_one_current_per_school
  on public.academic_terms(school_id) where is_current;

alter table public.academic_terms enable row level security;
create policy "Members read academic terms"
  on public.academic_terms for select to authenticated
  using ((select private.is_school_member(school_id)));
create policy "School admins manage academic terms"
  on public.academic_terms for all to authenticated
  using ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])))
  with check ((select private.has_school_role(school_id,
    array['proprietor','principal','administrator']::public.school_role[])));

revoke all on public.academic_terms from anon, authenticated;
grant select, insert, update, delete on public.academic_terms to authenticated;
