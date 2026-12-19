-- Expose the invitation acceptance RPC through PostgREST without exposing
-- the underlying SECURITY DEFINER implementation in the private schema.
create or replace function public.accept_staff_invitation(p_token text)
returns jsonb
language sql
security invoker
set search_path = ''
as $$
  select private.accept_staff_invitation(p_token);
$$;

revoke all on function public.accept_staff_invitation(text) from public, anon;
grant execute on function public.accept_staff_invitation(text) to authenticated;
