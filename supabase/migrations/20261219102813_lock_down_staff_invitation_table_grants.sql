-- Supabase default grants can include broad table privileges; explicitly narrow them.
revoke all on table public.staff_invitations from anon, authenticated;
grant select on table public.staff_invitations to authenticated;
grant insert (school_id,staff_id,email,role,token_hash,invited_by,expires_at)
  on table public.staff_invitations to authenticated;
grant update (revoked_at) on table public.staff_invitations to authenticated;
