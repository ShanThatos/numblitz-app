-- What nothing reads any more. Deploy the functions `contest` and `problems` without `trick_steps` first.
-- To undo: the table is made by 20261225124325_add_trick_steps.sql and 20261226234500_store_printed_files.sql,
-- and its rows are in the project's backups. The columns were empty, except `plan`, which only the first
-- contests had, and `model`, the name of an AI model that the tutor no longer uses.

-- Each trick's own code has its solutions since December 27, 2026. All saved questions and 92,400 new ones got
-- the same solutions without this table, except 33 questions of old tests and quizzes whose topics have moved.
drop table public.trick_steps;
drop function private.forget_printed_solutions();

-- Moved to `memberships` by 20261226000000_add_memberships.sql.
alter table public.tournament_students drop column access_code, drop column code_tries, drop column tried_at;

create table private.before_drop_contest_plans as select id, plan from public.contests where plan is not null;
alter table public.contests drop column plan;

-- The tutor is one model, `teacher`.
drop function if exists public.tutor_access_of(uuid);
drop function if exists public.tutor_access_of(uuid, boolean);
create function public.tutor_access_of(account uuid, counts_payment boolean default true)
returns table (access text, parent_email text, name text, teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select found.access, student.parent_email,
    nullif(split_part(trim(coalesce(student.name, (select p.full_name from public.profiles p where p.id = account))), ' ', 1), ''),
    case when found.access = 'open' then setup.teacher end,
    case when found.access = 'open' then setup.instructions end
  from private.tutor_setup setup
  left join public.tournament_students student on student.account_id = account
  cross join lateral (select case
    when not exists (
      select from public.membership_of(account) member
      where member.free_until is not null or (counts_payment and member.paid_until is not null)
    ) then 'member'
    when exists (select from private.tutor_turned_off off where off.account_id = account) then 'off'
    when not exists (
      select from public.tutor_permissions permission
      where permission.account_id = account and permission.terms >= 2
    ) then 'permission'
    else 'open'
  end as access) found;
$$;
revoke all on function public.tutor_access_of(uuid, boolean) from public, anon, authenticated;
grant execute on function public.tutor_access_of(uuid, boolean) to service_role;

drop function public.tutor_setup_for(uuid);
create function public.tutor_setup_for(pass uuid)
returns table (teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select setup.teacher, setup.instructions
  from private.tutor_setup setup, private.tutor_passes passes
  where passes.id = pass and passes.made_at > now() - interval '1 day';
$$;
revoke all on function public.tutor_setup_for(uuid) from public, anon, authenticated;
grant execute on function public.tutor_setup_for(uuid) to service_role;

alter table private.tutor_setup drop column model;
