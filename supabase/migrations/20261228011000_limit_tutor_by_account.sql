-- How much the tutor may be used in a day, which begins at midnight in Texas:
--   - each account can send so many messages: `messages_a_day`, or its own number in `tutor_limits`
--   - all accounts together can cost so much: `dollars_a_day`
--   - our tests, which use a pass, count apart and have a limit of their own: `test_dollars_a_day`,
--     so that they can't keep anyone out
-- To give one account another number:
--   insert into private.tutor_limits values ('<its id>', 100)
--   on conflict (account_id) do update set messages_a_day = excluded.messages_a_day;
-- Before this, one number of questions to the model (`most_a_day`, `count_tutor_question`) counted for
-- everything. Only versions of the function `tutor` from before December 28, 2026 use that.
-- To undo: drop the three functions, the three tables and the three columns made here.

alter table private.tutor_setup
  add column messages_a_day integer not null default 60 check (messages_a_day >= 0),
  add column dollars_a_day numeric not null default 15 check (dollars_a_day >= 0),
  add column test_dollars_a_day numeric not null default 10 check (test_dollars_a_day >= 0);

create table private.tutor_limits (
  account_id uuid primary key references auth.users (id) on delete cascade,
  messages_a_day integer not null check (messages_a_day >= 0)
);
create table private.tutor_use (
  day date not null,
  account_id uuid not null references auth.users (id) on delete cascade,
  messages integer not null default 0,
  dollars numeric not null default 0,
  primary key (day, account_id)
);
create index tutor_use_account_id_idx on private.tutor_use (account_id);
create table private.tutor_test_use (
  day date primary key,
  dollars numeric not null default 0
);
revoke all on private.tutor_limits, private.tutor_use, private.tutor_test_use from public, anon, authenticated;
alter table private.tutor_limits enable row level security;
alter table private.tutor_use enable row level security;
alter table private.tutor_test_use enable row level security;

-- Counts one message of an account. `reached` says which limit doesn't allow it, and is null if none does.
create function public.count_tutor_message(account uuid)
returns table (reached text, most integer)
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Chicago')::date;
  setup private.tutor_setup;
begin
  select * into setup from private.tutor_setup s where account = any (s.accounts);
  if not found then return query select 'messages', 0; return; end if;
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

-- Whether our tests may still ask today.
create function public.may_test_tutor()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select coalesce((select t.dollars from private.tutor_test_use t
    where t.day = (now() at time zone 'America/Chicago')::date), 0) < s.test_dollars_a_day
  from private.tutor_setup s;
$$;

-- What an answer of the model cost. Without an account it was a test.
create function public.add_tutor_cost(account uuid, cost numeric)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Chicago')::date;
begin
  if account is null then
    insert into private.tutor_test_use as used (day, dollars) values (today, cost)
    on conflict (day) do update set dollars = used.dollars + excluded.dollars;
  else
    insert into private.tutor_use as used (day, account_id, dollars) values (today, account, cost)
    on conflict (day, account_id) do update set dollars = used.dollars + excluded.dollars;
  end if;
end;
$$;

revoke execute on function public.count_tutor_message(uuid), public.may_test_tutor(), public.add_tutor_cost(uuid, numeric)
  from public, anon, authenticated;
grant execute on function public.count_tutor_message(uuid), public.may_test_tutor(), public.add_tutor_cost(uuid, numeric)
  to service_role;
