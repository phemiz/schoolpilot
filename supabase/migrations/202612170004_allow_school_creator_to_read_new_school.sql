-- The INSERT returns the new school ID before the owner membership trigger
-- can be relied on by the SELECT policy. Allow the authenticated creator to
-- read only schools they created; normal members retain membership-based access.
drop policy "Members read their schools" on public.schools;
create policy "Members and creators read their schools" on public.schools
for select to authenticated
using (
  (select private.is_school_member(id))
  or created_by = (select auth.uid())
);
