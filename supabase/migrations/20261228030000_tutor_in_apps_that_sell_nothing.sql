-- What a family paid on the website may open the tutor in an iPhone app only if that app sells the
-- membership too (Apple's rule 3.1.3(b)). The function `tutor` knows which app asks, and says with
-- `counts_payment` whether a payment counts. Free access counts everywhere, as in the function `contest`.
--
-- To undo: put the function `tutor` back first, then drop this one and put back `tutor_access_of` from
-- the migration open_tutor_to_members.

drop function public.tutor_access_of(uuid);
create function public.tutor_access_of(account uuid, counts_payment boolean default true)
returns table (access text, parent_email text, name text, model text, teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select found.access, student.parent_email,
    nullif(split_part(trim(coalesce(student.name, (select p.full_name from public.profiles p where p.id = account))), ' ', 1), ''),
    case when found.access = 'open' then setup.model end,
    case when found.access = 'open' then setup.teacher end,
    case when found.access = 'open' then setup.instructions end
  from private.tutor_setup setup
  left join public.tournament_students student on student.account_id = account
  cross join lateral (select case
    when account = any (setup.accounts) then 'open'
    when not setup.is_open
      and not exists (select from private.test_accounts test where test.account_id = account) then 'closed'
    when not exists (
      select from public.membership_of(account) member
      where member.free_until is not null or (counts_payment and member.paid_until is not null)
    ) then 'member'
    when not exists (
      select from public.tutor_permissions permission
      where permission.account_id = account and permission.terms >= 1
    ) then 'permission'
    else 'open'
  end as access) found;
$$;
revoke execute on function public.tutor_access_of(uuid, boolean) from public, anon, authenticated;
grant execute on function public.tutor_access_of(uuid, boolean) to service_role;
