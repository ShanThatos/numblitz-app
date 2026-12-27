-- For looking after the tutor without the owner's account: reading what is left to spend on its AI
-- model, and trying it. Only someone who can write to the database can make a pass:
--   insert into private.tutor_passes default values returning id;
-- To undo: drop the function and the table.

create table private.tutor_passes (
  id uuid primary key default gen_random_uuid(),
  made_at timestamptz not null default now()
);
revoke all on private.tutor_passes from public, anon, authenticated;

-- The account that a pass stands for, or null. A pass is good for a day.
create function public.tutor_pass_holder(pass uuid)
returns uuid
language sql stable security definer set search_path = ''
as $$
  select setup.accounts[1] from private.tutor_setup setup, private.tutor_passes passes
  where passes.id = pass and passes.made_at > now() - interval '1 day';
$$;
revoke execute on function public.tutor_pass_holder(uuid) from public, anon, authenticated;
grant execute on function public.tutor_pass_holder(uuid) to service_role;
