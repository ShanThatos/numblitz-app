-- The tutor for members, once a parent has said yes to it.
--
-- `is_open` in private.tutor_setup is the switch. While it is false, only the accounts named there have the
-- tutor, and it is hidden from everyone else. Made-up accounts already find it open, for testing.
--   To open:  update private.tutor_setup set is_open = true;
--   To close: update private.tutor_setup set is_open = false;
-- The answers come straight from Anthropic, whose rules allow services for children. Many who sell the same
-- models forbid them, so read their rules before changing that.
--
-- Claude Max pays $100 of answers a month, and without them the tutor stops. What it costs:
--   select * from private.tutor_spending order by day desc limit 31;
--
-- A parent's yes is a row in tutor_permissions, made with a code from an email, as for competitions. It has
-- the version of what they agreed to (`terms`). When the tutor saves or shares more about a child, raise the
-- number here in `tutor_access_of` and `TERMS` in the function, and every parent is asked again.
--
-- A photo in a conversation is deleted after 30 days, and conversations go with the account or when a
-- parent takes the yes back. The privacy policy names both, so change it with them.
--
-- To undo: close the tutor, put the function `tutor` back on commit 2a95ef3 of numblitz-server, then drop the
-- two jobs, the functions and the two tables made here, and put back count_tutor_message, may_test_tutor and my_sections.

alter table private.tutor_setup add column is_open boolean not null default false;
alter table private.tutor_setup add column test_dollars_a_month numeric not null default 20;
-- Together at most $95 in 30 days.
update private.tutor_setup set messages_a_day = 30, dollars_a_day = 2.5;

create or replace function public.may_test_tutor()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce(sum(t.dollars) filter (where t.day = today.day), 0) < s.test_dollars_a_day
    and coalesce(sum(t.dollars), 0) < s.test_dollars_a_month
  from private.tutor_setup s
  cross join (select (now() at time zone 'America/Chicago')::date as day) today
  left join private.tutor_test_use t on t.day > today.day - 30
  group by s.test_dollars_a_day, s.test_dollars_a_month;
$$;

-- For the daily check. Estimates from the tokens, by day in Texas.
create view private.tutor_spending as
select day, messages, students, tests,
  sum(students + tests) over (order by day range between interval '29 days' preceding and current row) as dollars_in_30_days
from (
  select day, sum(messages) as messages, sum(students) as students, sum(tests) as tests
  from (
    select day, messages, dollars as students, 0 as tests from private.tutor_use
    union all select day, 0, 0, dollars from private.tutor_test_use
  ) each_use group by day
) days;
revoke all on private.tutor_spending from public, anon, authenticated;
-- Vercel's credit pays for nothing any more.
select cron.unschedule('tutor-credit');
drop procedure if exists private.read_tutor_credit();
drop table if exists private.tutor_credit;

create table public.tutor_permissions (
  account_id uuid primary key references auth.users (id) on delete cascade,
  parent_email text not null,
  -- In the link that takes the permission back, which only the parent gets.
  token uuid not null unique,
  terms integer not null,
  agreed_at timestamptz not null,
  -- The id of the second email, which goes out a day after the yes.
  confirm_mail text
);
create table public.tutor_codes (
  id uuid primary key,
  account_id uuid not null references auth.users (id) on delete cascade,
  email text not null,
  hash text not null,
  tries integer not null default 0,
  sent_at timestamptz not null
);
create index tutor_codes_account_id_idx on public.tutor_codes (account_id);
-- No rules, so only the service key gets in.
alter table public.tutor_permissions enable row level security;
alter table public.tutor_codes enable row level security;
revoke all on public.tutor_permissions, public.tutor_codes from anon, authenticated;
grant select, insert, update, delete on public.tutor_permissions, public.tutor_codes to service_role;

-- What an account may do with the tutor. Null is someone who isn't signed in.
--   closed      there is no tutor for them
--   member      it is for members, and they aren't one
--   permission  a member whose parent hasn't said yes
--   open        they can use it
create function public.tutor_access_of(account uuid)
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
      where member.free_until is not null or member.paid_until is not null
    ) then 'member'
    when not exists (
      select from public.tutor_permissions permission
      where permission.account_id = account and permission.terms >= 1
    ) then 'permission'
    else 'open'
  end as access) found;
$$;

create or replace function public.count_tutor_message(account uuid)
returns table (reached text, most integer)
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Chicago')::date;
  setup private.tutor_setup;
begin
  if (select a.access from public.tutor_access_of(account) a) <> 'open' then
    return query select 'messages', 0;
    return;
  end if;
  select * into setup from private.tutor_setup;
  most := coalesce((select l.messages_a_day from private.tutor_limits l where l.account_id = account), setup.messages_a_day);
  if (select coalesce(sum(u.dollars), 0) from private.tutor_use u where u.day = today) >= setup.dollars_a_day then
    reached := 'dollars';
  else
    insert into private.tutor_use as used (day, account_id) values (today, account) on conflict do nothing;
    update private.tutor_use u set messages = u.messages + 1
    where u.day = today and u.account_id = account and u.messages < most;
    if not found then reached := 'messages'; end if;
  end if;
  return next;
end;
$$;

-- Counts one more try of a code. Nothing if it can't be used any more: after 15 minutes, or 5 tries.
create function public.try_tutor_code(account uuid, code uuid)
returns table (hash text, email text)
language sql security definer set search_path = ''
as $$
  update public.tutor_codes sent set tries = sent.tries + 1
  where sent.id = code and sent.account_id = account and sent.tries < 5
    and sent.sent_at > now() - interval '15 minutes'
  returning sent.hash, sent.email;
$$;

create function private.tutor_permission_list()
returns table (account_id uuid, parent_email text, token uuid, name text, agreed_at timestamptz, confirm_mail text)
language sql stable security definer set search_path = ''
as $$
  select permission.account_id, permission.parent_email, permission.token,
    nullif(split_part(trim(coalesce(student.name, profile.full_name)), ' ', 1), ''),
    permission.agreed_at, permission.confirm_mail
  from public.tutor_permissions permission
  left join public.tournament_students student on student.account_id = permission.account_id
  left join public.profiles profile on profile.id = permission.account_id;
$$;
create function public.tutor_permission_with(token uuid)
returns table (account_id uuid, parent_email text, token uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select p.account_id, p.parent_email, p.token, p.name from private.tutor_permission_list() p
  where p.token = tutor_permission_with.token;
$$;
create function public.unconfirmed_tutor_permissions(most integer)
returns table (account_id uuid, parent_email text, token uuid, name text)
language sql stable security definer set search_path = ''
as $$
  select p.account_id, p.parent_email, p.token, p.name from private.tutor_permission_list() p
  where p.confirm_mail is null and p.agreed_at < now() - interval '1 day'
  order by p.agreed_at limit most;
$$;
revoke execute on function private.tutor_permission_list() from public, anon, authenticated;
revoke execute on function public.tutor_access_of(uuid), public.try_tutor_code(uuid, uuid),
  public.tutor_permission_with(uuid), public.unconfirmed_tutor_permissions(integer) from public, anon, authenticated;
grant execute on function public.tutor_access_of(uuid), public.try_tutor_code(uuid, uuid),
  public.tutor_permission_with(uuid), public.unconfirmed_tutor_permissions(integer) to service_role;

-- The bar asks for the sections that aren't there for everyone. Once the tutor is open, everyone has it.
create or replace function public.my_sections()
returns text[]
language sql stable security definer set search_path = ''
as $$
  select case when access = 'closed' then '{}' else '{tutor}'::text[] end
  from public.tutor_access_of(auth.uid());
$$;
grant execute on function public.my_sections() to anon;

create procedure private.do_tutor_chores()
language plpgsql set search_path = ''
as $$
begin
  delete from public.tutor_codes where sent_at < now() - interval '1 day';
  delete from public.tutor_photos photo where photo.created_at < now() - interval '30 days'
    -- The accounts that try it out keep theirs. They belong to no student.
    and not exists (
      select from public.tutor_chats chat, private.tutor_setup setup
      where chat.id = photo.chat_id and chat.account_id = any (setup.accounts)
    );
  if exists (select from public.unconfirmed_tutor_permissions(1)) then
    perform extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
    perform extensions.http_post(
      split_part(public.get_numblitz_server(), '/functions/', 1) || '/functions/v1/tutor/chores', '{}', 'application/json'
    );
  end if;
end;
$$;
revoke execute on procedure private.do_tutor_chores() from public, anon, authenticated;
select cron.schedule('tutor-chores', '47 * * * *', 'call private.do_tutor_chores()');
