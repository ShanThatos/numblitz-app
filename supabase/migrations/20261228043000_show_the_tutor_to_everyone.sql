-- Everyone finds the tutor, and nobody has a special way into it (the owner's wish, December 2026). Members
-- use it once a parent has said yes, and everyone else gets the page that says what it is. So the switch
-- `is_open` and the list `accounts` go, with everything that read them, and also what was left of the first
-- daily limit.
--
-- To stop the tutor's answers at once, for example because they cost too much:
--   update private.tutor_setup set dollars_a_day = 0;
--
-- To undo: put the two columns back, then the functions from open_tutor_to_members,
-- tutor_in_apps_that_sell_nothing and add_test_accounts, and the function `tutor` on commit 3e99e15.

-- As in tutor_in_apps_that_sell_nothing, without the switch and the list.
drop function if exists public.tutor_access_of(uuid);
create or replace function public.tutor_access_of(account uuid, counts_payment boolean default true)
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

-- What a try with a pass runs with. It belongs to no account.
create function public.tutor_setup_for(pass uuid)
returns table (model text, teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select setup.model, setup.teacher, setup.instructions
  from private.tutor_setup setup, private.tutor_passes passes
  where passes.id = pass and passes.made_at > now() - interval '1 day';
$$;
revoke execute on function public.tutor_setup_for(uuid) from public, anon, authenticated;
grant execute on function public.tutor_setup_for(uuid) to service_role;
drop function public.tutor_pass_holder(uuid);

-- Photos go after 30 days for everyone.
create or replace procedure private.do_tutor_chores()
language plpgsql set search_path = ''
as $$
begin
  delete from public.tutor_codes where sent_at < now() - interval '1 day';
  delete from public.tutor_photos where created_at < now() - interval '30 days';
  if exists (select from public.unconfirmed_tutor_permissions(1)) then
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
    perform extensions.http_post(
      split_part(public.get_numblitz_server(), '/functions/', 1) || '/functions/v1/tutor/chores', '{}', 'application/json'
    );
  end if;
end;
$$;

-- As in add_test_accounts. The kind `tutor` is now a member whose parent has said yes.
create or replace function private.make_test_account(
  kinds text[] default '{new}',
  grade integer default 7,
  page text default '/',
  hours integer default 6,
  -- For scripts that make many: the address is then delivered+<label>@resend.dev.
  label text default 'agent-' || encode(extensions.gen_random_bytes(6), 'hex'),
  site text default 'https://numblitz.app'
) returns table (link text, email text, account_id uuid, ends_at timestamptz)
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  account constant uuid := gen_random_uuid();
  -- A test address of our mail service. Its mail reaches nobody.
  address constant text := 'delivered+' || label || '@resend.dev';
  stops constant timestamptz := now() + make_interval(hours => hours);
  is_member constant boolean := kinds && '{member,history,mid_test,tutor}';
  is_signed_up constant boolean := kinds && '{signed_up,member,free,ended,history,mid_test,competition,tutor}';
  student uuid;
begin
  if not kinds <@ '{new,student,signed_up,member,free,ended,history,mid_test,competition,tutor}' then
    raise exception 'There is no such kind of account: %', kinds;
  end if;
  if 'new' = any (kinds) and is_signed_up then
    raise exception 'A new account has no student yet, so it goes with nothing else';
  end if;
  if num_nulls(kinds, grade, page, hours, label, site) > 0 then raise exception 'Nothing may be null'; end if;
  if 'competition' = any (kinds)
    and (select count(*) from private.test_accounts test where 'competition' = any (test.kinds)) >= 5 then
    raise exception 'There are already 5 accounts with competitions of their own. Delete them first';
  end if;
  if grade not between 3 and 8 then raise exception 'NumBlitz is for grades 3 to 8'; end if;
  if hours not between 2 and 24 then raise exception 'An account lasts 2 to 24 hours'; end if;
  if label !~ '^[a-z0-9-]{1,40}$' then raise exception 'A label has only a-z, 0-9 and -'; end if;

  -- First of all, so that the rules below already know it.
  insert into private.test_accounts (account_id, email, kinds, ends_at)
  values (account, address, make_test_account.kinds, stops);
  -- Like one that Supabase makes for a new address. An address that has an account is refused.
  insert into auth.users (
    instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', account, 'authenticated', 'authenticated', address, now(),
    '{"provider": "email", "providers": ["email"]}', '{"email_verified": true}',
    case when 'history' = any (kinds) then now() - interval '90 days' else now() end, now(), '', '', '', ''
  );
  insert into auth.identities (
    id, user_id, provider, provider_id, identity_data, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), account, 'email', account::text,
    jsonb_build_object('sub', account, 'email', address, 'email_verified', false, 'phone_verified', false),
    now(), now(), now()
  );

  if is_signed_up then
    insert into public.tournament_students (account_id, name, grade, parent_email, agreed_at)
    values (account, 'Test Student', make_test_account.grade, address, now())
    returning id into student;
  end if;
  if is_signed_up or 'student' = any (kinds) then
    perform public.save_student(account, 'Test Student', make_test_account.grade);
  end if;

  if is_member and not kinds && '{free,ended}' then
    insert into public.memberships (account_id, agreed_at, status, paid_until, renews_at)
    values (account, now(), 'active', now() + interval '33 days', now() + interval '30 days');
  elsif 'ended' = any (kinds) then
    insert into public.memberships (account_id, agreed_at, status, paid_until, renews_at, ends_at)
    values (account, now() - interval '37 days', 'canceled', now() - interval '7 days',
      now() - interval '7 days', now() - interval '7 days');
  end if;
  if 'free' = any (kinds) then
    insert into public.membership_gifts (email, free_until) values (address, stops);
  end if;

  if 'history' = any (kinds) then perform private.add_test_history(account, student, make_test_account.grade); end if;
  if 'mid_test' = any (kinds) then
    insert into public.tournament_entries (student_id, subject, grade, questions, answers, seconds, started_at)
    select student, 'number_sense', make_test_account.grade, jsonb_agg(question order by n),
      jsonb_agg(question -> 'answer' order by n) filter (where n <= 12),
      jsonb_agg(case when n <= 12 then 5 else 0 end order by n), now() - interval '1 minute'
    from private.test_questions(80, 0);
  end if;
  if 'competition' = any (kinds) then
    -- With questions, or the function `contest` would make them for the next family that opens the list.
    -- Several at once are too much work for it, and that family would get an error.
    insert into public.contests
      (title, event, level, minutes, opens_at, closes_at, results_at, hidden, testers, members_only, questions)
    select 'Test competition', event, case when grade <= 5 then 'elementary' else 'middle' end, minutes, now(),
      now() + (stops - now()) / 2, now() + (stops - now()) / 2 + make_interval(mins => minutes, secs => 10),
      true, array[account], false,
      (select jsonb_agg(question order by n) from private.test_questions(amount, 9, event = 'math'))
    from (values ('number_sense', 10, 80), ('math', 40, 50)) test (event, minutes, amount);
  end if;
  if 'tutor' = any (kinds) then
    -- With a second email already sent, because this one's mail reaches nobody.
    insert into public.tutor_permissions (account_id, parent_email, token, terms, agreed_at, confirm_mail)
    values (account, address, gen_random_uuid(), 1, now(), 'none');
  end if;

  return query select private.test_account_link(address, page, site), address, account, stops;
end;
$$;

create or replace function private.delete_test_accounts(everyone boolean default false) returns integer
language plpgsql set search_path = ''
as $$
declare
  test private.test_accounts;
  deleted integer := 0;
begin
  for test in select * from private.test_accounts where everyone or ends_at <= now() loop
    begin
      -- An account that deleted itself leaves this row without its id. The job `membership-chores` deletes it.
      delete from public.memberships where account_id = test.account_id;
      delete from public.membership_gifts where email = test.email;
      delete from public.tournament_codes where account_id = test.account_id or email = test.email;
      -- All else goes with the account.
      delete from auth.users where id = test.account_id;
      delete from public.contests
      where hidden and title = 'Test competition' and testers = array[test.account_id];
      delete from private.test_accounts where account_id = test.account_id;
      deleted := deleted + 1;
    exception when others then
      raise warning 'The made-up account % is still there: %', test.email, sqlerrm;
    end;
  end loop;
  return deleted;
end;
$$;

-- The bar shows the tutor to everyone, so the website no longer asks.
drop function public.my_sections();

-- Nothing has used these since the limits by account.
drop function public.tutor_setup_of(uuid);
drop function public.count_tutor_question(uuid);
drop table private.tutor_questions;

alter table private.tutor_setup drop column is_open, drop column accounts, drop column most_a_day;
