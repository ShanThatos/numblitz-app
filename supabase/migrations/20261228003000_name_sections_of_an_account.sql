-- Sections of the app that only some accounts have. The bar asks for them after someone signs in, and
-- shows what it gets. Everyone else gets an empty list, which says nothing about what others have.
-- To undo: drop function public.my_sections(); the bar then shows the sections that everyone has.

create function public.my_sections()
returns text[]
language sql stable security definer set search_path = ''
as $$
  select coalesce(array_agg('tutor'::text), '{}') from private.tutor_setup setup
  where auth.uid() = any (setup.accounts);
$$;
revoke all on function public.my_sections() from public, anon;
grant execute on function public.my_sections() to authenticated;
