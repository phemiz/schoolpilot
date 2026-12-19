-- Secure, expiring invitations that link an existing staff record to a verified Auth account.
create table public.staff_invitations (
  id uuid primary key default gen_random_uuid(),
  school_id uuid not null references public.schools(id) on delete cascade,
  staff_id uuid not null,
  email text not null check (email = lower(btrim(email)) and email ~* '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'),
  role public.school_role not null default 'teacher' check (role = 'teacher'),
  token_hash text not null unique check (token_hash ~ '^[a-f0-9]{64}$'),
  invited_by uuid not null references public.profiles(id),
  expires_at timestamptz not null,
  accepted_at timestamptz,
  accepted_by uuid references public.profiles(id),
  revoked_at timestamptz,
  created_at timestamptz not null default now(),
  constraint staff_invitations_school_staff_fkey
    foreign key (school_id,staff_id) references public.staff(school_id,id) on delete cascade,
  constraint staff_invitations_acceptance_pair
    check ((accepted_at is null and accepted_by is null) or (accepted_at is not null and accepted_by is not null))
);
create unique index staff_one_profile_per_school
  on public.staff(school_id,profile_id) where profile_id is not null;
create unique index staff_one_open_invitation
  on public.staff_invitations(school_id,staff_id)
  where accepted_at is null and revoked_at is null;
create index staff_invitations_school_created_idx
  on public.staff_invitations(school_id,created_at desc);

alter table public.staff_invitations enable row level security;
create policy "School leaders and HR read staff invitations"
on public.staff_invitations for select to authenticated
using ((select private.has_school_role(school_id,
  array['proprietor'::public.school_role,'principal'::public.school_role,
        'administrator'::public.school_role,'hr_officer'::public.school_role])));
create policy "School leaders and HR create teacher invitations"
on public.staff_invitations for insert to authenticated
with check (
  invited_by = (select auth.uid())
  and role = 'teacher'
  and expires_at > now()
  and expires_at <= now() + interval '8 days'
  and (select private.has_school_role(school_id,
    array['proprietor'::public.school_role,'principal'::public.school_role,
          'administrator'::public.school_role,'hr_officer'::public.school_role]))
  and exists (
    select 1 from public.staff s
    where s.school_id = staff_invitations.school_id
      and s.id = staff_invitations.staff_id
      and s.employment_status = 'active'
      and s.profile_id is null
  )
);
create policy "School leaders and HR revoke teacher invitations"
on public.staff_invitations for update to authenticated
using (
  accepted_at is null and revoked_at is null
  and (select private.has_school_role(school_id,
    array['proprietor'::public.school_role,'principal'::public.school_role,
          'administrator'::public.school_role,'hr_officer'::public.school_role]))
)
with check (
  revoked_at is not null
  and (select private.has_school_role(school_id,
    array['proprietor'::public.school_role,'principal'::public.school_role,
          'administrator'::public.school_role,'hr_officer'::public.school_role]))
);
grant select on public.staff_invitations to authenticated;
grant insert (school_id,staff_id,email,role,token_hash,invited_by,expires_at)
  on public.staff_invitations to authenticated;
grant update (revoked_at) on public.staff_invitations to authenticated;

create or replace function private.accept_staff_invitation(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_email text;
  v_email_confirmed_at timestamptz;
  v_invite public.staff_invitations%rowtype;
  v_staff public.staff%rowtype;
  v_membership public.school_memberships%rowtype;
begin
  if v_user_id is null then
    raise exception using errcode = '28000', message = 'Sign in before accepting this invitation.';
  end if;
  if p_token is null or length(p_token) < 32 or length(p_token) > 128 then
    raise exception using errcode = '22023', message = 'This invitation link is invalid.';
  end if;

  select u.email,u.email_confirmed_at
    into v_email,v_email_confirmed_at
  from auth.users u where u.id = v_user_id;
  if v_email is null or v_email_confirmed_at is null then
    raise exception using errcode = '28000', message = 'Confirm your email address before accepting this invitation.';
  end if;

  select i.* into v_invite
  from public.staff_invitations i
  where i.token_hash = encode(extensions.digest(p_token,'sha256'),'hex')
  for update;
  if not found or v_invite.accepted_at is not null or v_invite.revoked_at is not null
     or v_invite.expires_at <= now() then
    raise exception using errcode = '22023', message = 'This invitation has expired, been used or been revoked.';
  end if;
  if lower(btrim(v_email)) <> v_invite.email then
    raise exception using errcode = '42501', message = 'Sign in with the email address that received this invitation.';
  end if;

  select s.* into v_staff
  from public.staff s
  where s.school_id = v_invite.school_id and s.id = v_invite.staff_id
  for update;
  if not found or v_staff.employment_status <> 'active' then
    raise exception using errcode = '23514', message = 'This staff record is no longer active.';
  end if;
  if v_staff.profile_id is not null and v_staff.profile_id <> v_user_id then
    raise exception using errcode = '23505', message = 'This staff record is already linked to another account.';
  end if;

  select m.* into v_membership
  from public.school_memberships m
  where m.school_id = v_invite.school_id and m.user_id = v_user_id
  for update;
  if found then
    if v_membership.role <> 'teacher' or v_membership.status = 'suspended' then
      raise exception using errcode = '23505', message = 'This account already has a different or suspended role in this school.';
    end if;
    update public.school_memberships
      set status = 'active'
      where id = v_membership.id;
  else
    insert into public.school_memberships(school_id,user_id,role,status)
    values (v_invite.school_id,v_user_id,'teacher','active');
  end if;

  update public.staff set profile_id = v_user_id
    where school_id = v_invite.school_id and id = v_invite.staff_id
      and (profile_id is null or profile_id = v_user_id);

  update public.staff_invitations
    set accepted_at = now(), accepted_by = v_user_id
    where id = v_invite.id;

  return jsonb_build_object(
    'school_id',v_invite.school_id,
    'staff_id',v_invite.staff_id,
    'staff_name',v_staff.first_name || ' ' || v_staff.last_name,
    'role','teacher'
  );
end;
$$;
revoke all on function private.accept_staff_invitation(text) from public, anon;
grant execute on function private.accept_staff_invitation(text) to authenticated;
