-- The tutor can use a stronger model for its own words, while the usual one solves and checks. Empty
-- means that the usual one does everything, as before.
-- To switch: update private.tutor_setup set teacher = 'anthropic/claude-sonnet-5.6';
-- To go back: update private.tutor_setup set teacher = null;

alter table private.tutor_setup add column teacher text;

drop function public.tutor_setup_of(uuid);
create function public.tutor_setup_of(account uuid)
returns table (model text, teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select setup.model, setup.teacher, setup.instructions from private.tutor_setup setup
  where account = any (setup.accounts);
$$;
revoke execute on function public.tutor_setup_of(uuid) from public, anon, authenticated;
grant execute on function public.tutor_setup_of(uuid) to service_role;
