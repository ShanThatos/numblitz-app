-- Made-up accounts, so that agents can use the live site as a new family, a student or a member.
-- Only someone who can write to the database can make one:
--
--   select * from private.make_test_account();                                  -- a new account, no student
--   select * from private.make_test_account('{student}', grade => 4);           -- elementary school
--   select * from private.make_test_account('{member,history}', page => '/progress');
--
-- Opening the `link` signs that browser in. It works once and for an hour. Never open it in a browser
-- where a real person is signed in, because it takes their place. For another link:
--   select private.test_account_link('<email>');
-- The kinds can be combined:
--   new          no student yet, so the site asks for the name and grade
--   student      has a name and grade
--   signed_up    a parent also said yes to competitions
--   member       pays (no payment stands behind it)
--   free         has free access. The owner sees it on /membership/give until it ends
--   ended        paid until last week
--   history      a member with three months of quizzes, practice tests and finished tricks
--   mid_test     a member in the middle of a number sense practice test, with 9 minutes left
--   competition  can take hidden competitions of its own that are open now, in both subjects. At most
--                5 of these at a time, because the list of competitions reads only the 50 newest
--   tutor        a member whose parent said yes to the tutor. Its messages cost money and count for the day's
--                limit
--
-- What keeps families safe:
--   * The function only makes new accounts, at addresses that reach nobody. It can't sign in to others.
--   * A made-up account can't start a competition that families see, so it is never in a ranking. It
--     gets no reminders or results by email, and can't begin a payment with real money. Starting a
--     competition of families answers with an error 500, which is no outage.
--   * It is deleted with all it has after a few hours (`ends_at`), by the job `delete-test-accounts`.
--     To delete them all now: select private.delete_test_accounts(everyone => true);
-- Leave them out of all counts of families: private.test_accounts has them.
--
-- To undo: delete them all, then
--   select cron.unschedule('delete-test-accounts');
--   drop trigger keep_test_accounts_out on public.tournament_entries;
--   drop trigger keep_test_accounts_quiet on public.tournament_students;
--   drop trigger keep_test_accounts_from_paying on public.memberships;
--   put back `membership_of` from the migration take_purchases_from_the_app,
--   and drop the functions and the table made here.

create table private.test_accounts (
  -- Without a reference to auth.users: what an account leaves behind must still be found once it is gone.
  account_id uuid primary key,
  email text not null unique,
  kinds text[] not null,
  made_at timestamptz not null default now(),
  ends_at timestamptz not null
);
revoke all on private.test_accounts from public, anon, authenticated, service_role;

-- A link that signs in once. Supabase checks it, and stops taking it after an hour.
create function private.test_account_link(
  address text,
  page text default '/',
  site text default 'https://numblitz.app'
) returns text
language plpgsql set search_path = ''
as $$
declare
  account uuid := (
    select test.account_id from private.test_accounts test
    join auth.users on users.id = test.account_id and users.email = test.email
    where test.email = address and test.ends_at > now()
  );
  token text := encode(extensions.gen_random_bytes(28), 'hex');
begin
  if account is null then raise exception 'This is not a made-up account that still works'; end if;
  if page !~ '^/[A-Za-z0-9/_?=.-]*$' or page like '//%' then
    raise exception 'The page must be an address on the site, such as /progress';
  end if;
  update auth.users set recovery_token = token, recovery_sent_at = now() where id = account;
  delete from auth.one_time_tokens where user_id = account;
  insert into auth.one_time_tokens (id, user_id, token_type, token_hash, relates_to)
  values (gen_random_uuid(), account, 'recovery_token', token, address);
  return split_part(public.get_numblitz_server(), '/functions/', 1)
    || '/auth/v1/verify?type=magiclink&token=' || token || '&redirect_to=' || site
    -- The address that Supabase goes to is itself part of an address.
    || replace(replace(page, '?', '%3F'), '=', '%3D');
end;
$$;

create function private.make_test_account(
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
  is_member constant boolean := kinds && '{member,history,mid_test}';
  is_signed_up constant boolean := kinds && '{signed_up,member,free,ended,history,mid_test,competition}';
  student uuid;
begin
  if not kinds <@ '{new,student,signed_up,member,free,ended,history,mid_test,competition,tutor}' then
    raise exception 'There is no such kind of account: %', kinds;
  end if;
  if 'new' = any (kinds) and is_signed_up then
    raise exception 'A new account has no student yet, so it goes with nothing but the tutor';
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
    -- At the end, because a pass for the tutor stands for the first one.
    update private.tutor_setup set accounts = accounts || account;
  end if;

  return query select private.test_account_link(address, page, site), address, account, stops;
end;
$$;

-- Easy questions of real tricks, for tests and quizzes that were never taken. `variant` changes the numbers.
-- With choices they suit general math.
create function private.test_questions(amount integer, variant integer, with_choices boolean default false)
returns table (n integer, question jsonb)
language sql immutable set search_path = ''
as $$
  select n, jsonb_build_object(
    'name', name, 'question', format('$%s$', asked), 'units', '', 'rtl', false, 'any_form', false
  ) || case when with_choices then jsonb_build_object(
    'choices', (select jsonb_agg(format('$%s$', answer + (place - n % 5) * 10) order by place)
      from generate_series(0, 4) place),
    'answer', substr('ABCDE', n % 5 + 1, 1), 'written', format('$%s$', answer), 'format', 'multiplechoice'
  ) else jsonb_build_object('choices', null, 'answer', format('$%s$', answer), 'format', 'number') end
  from generate_series(1, amount) n
  cross join lateral (select 12 + (n * 7 + variant * 5) % 77 as a) number
  cross join lateral (values
    (0, 'multiplying_by_11', a || ' \times 11', a * 11),
    (1, 'squares', a || '^2', a * a),
    (2, 'multiplying_by_25', a || ' \times 25', a * 25),
    (3, 'warmup', a || ' + ' || (a + 19), a + a + 19)
  ) kind (kind, name, asked, answer)
  where kind = n % 4;
$$;

create function private.add_test_history(account uuid, student uuid, grade integer) returns void
language plpgsql set search_path = ''
as $$
begin
  -- Tricks that are done.
  insert into public.scores (user_id, model_id, type, result, created_at)
  select account, id, 'device_quiz', '{"score": 100}', now() - interval '80 days'
  from public.tricks_view order by id limit 30;
  -- Quizzes of 20 questions. Every one gets better, but the last one goes badly.
  insert into public.scores (user_id, model_id, type, result, created_at)
  select account, trick.id, 'practice_quiz', json_build_object(
      'score', quiz.correct * 5, 'correct', quiz.correct, 'total', 20, 'time', 300 - quiz.n * 10,
      'problems', quiz.problems, 'answers', quiz.answers
    ), now() - quiz.ago
  from (
    select n, name, correct, ago, jsonb_agg(question order by row) problems,
      jsonb_agg(case when row <= correct then question ->> 'answer' else '$1$' end order by row) answers
    from (values
      (1, 'multiplying_by_11', 11, interval '70 days'), (2, 'multiplying_by_11', 15, interval '55 days'),
      (3, 'squares', 12, interval '40 days'), (4, 'multiplying_by_11', 19, interval '30 days'),
      (5, 'squares', 17, interval '15 days'), (6, 'multiplying_by_25', 9, interval '2 days')
    ) quiz (n, name, correct, ago)
    cross join lateral (
      select row_number() over (order by made.n) as row, made.question
      from private.test_questions(80, quiz.n) made where made.question ->> 'name' = quiz.name
    ) asked
    group by n, name, correct, ago
  ) quiz
  join public.tricks_view trick on trick.name = quiz.name;
  -- Older practice tests, of which only the score is kept.
  insert into public.practice_scores (student_id, subject, taken_at, score)
  select student, subject, now() - make_interval(days => 85 - n * 6), 40 + n * 12 + n % 3 * 15
  from generate_series(1, 9) n, unnest('{number_sense,math}'::text[]) subject;
  -- And the latest ones, whole. Every seventh answer is wrong.
  insert into public.tournament_entries
    (student_id, subject, grade, questions, answers, seconds, started_at, finished_at, score, correct, missed)
  select student, 'number_sense', add_test_history.grade, questions, answers, seconds, taken,
    taken + interval '10 minutes', (reached - wrong) * 5 - wrong * 4, reached - wrong, wrong
  from generate_series(1, 4) test
  cross join lateral (select 40 + test * 8 as reached, now() - make_interval(days => 26 - test * 6) as taken) plan
  cross join lateral (select reached / 7 as wrong) misses
  cross join lateral (
    select jsonb_agg(question order by n) as questions,
      jsonb_agg(case when n % 7 = 0 then '$1$' else question ->> 'answer' end order by n)
        filter (where n <= reached) as answers,
      jsonb_agg(case when n <= reached then 4 + n % 9 else 0 end order by n) as seconds
    from private.test_questions(80, test)
  ) made;
end;
$$;

-- Gives how many it deleted. One that can't be deleted is tried again in an hour, and holds up no other.
create function private.delete_test_accounts(everyone boolean default false) returns integer
language plpgsql set search_path = ''
as $$
declare
  test private.test_accounts;
  deleted integer := 0;
begin
  for test in select * from private.test_accounts where everyone or ends_at <= now() loop
    begin
      update private.tutor_setup set accounts = array_remove(accounts, test.account_id)
      where test.account_id = any (accounts);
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

-- These three also run for families, so they only look up one row and let everyone else through.

create function private.keep_test_accounts_out() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (
    select from public.tournament_students student
    join private.test_accounts test on test.account_id = student.account_id
    where student.id = new.student_id and not exists (
      select from public.contests contest
      where contest.id = new.contest_id and contest.hidden and test.account_id = any (contest.testers)
    )
  ) then
    raise exception 'A made-up account can''t take a competition of families';
  end if;
  return new;
end;
$$;
create trigger keep_test_accounts_out before insert or update of contest_id, student_id on public.tournament_entries
  for each row when (new.contest_id is not null) execute function private.keep_test_accounts_out();

create function private.keep_test_accounts_quiet() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from private.test_accounts where account_id = new.account_id) then
    new.mail_stopped_at := coalesce(new.mail_stopped_at, now());
    new.confirm_mail := coalesce(new.confirm_mail, 'none');
  end if;
  return new;
end;
$$;
create trigger keep_test_accounts_quiet before insert or update on public.tournament_students
  for each row when (new.mail_stopped_at is null or new.confirm_mail is null)
  execute function private.keep_test_accounts_quiet();

create function private.keep_test_accounts_from_paying() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from private.test_accounts where account_id = new.account_id)
    and (select is_on from private.membership_switch) then
    raise exception 'A made-up account can''t pay with real money';
  end if;
  return new;
end;
$$;
create trigger keep_test_accounts_from_paying before insert or update of customer on public.memberships
  for each row when (new.customer is not null) execute function private.keep_test_accounts_from_paying();

-- For made-up accounts, paying stays off once it is on for families. Otherwise as before.
create or replace function public.membership_of(account uuid)
returns table (
  free_until timestamptz, paid_until timestamptz, is_on boolean, is_live boolean, is_owner boolean,
  prints_locked boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    (select max(free.until) from (
      select code.free_until as until
      from public.memberships member
      join public.access_codes code on code.code = member.access_code
      where member.account_id = account
      union all
      select gift.free_until from public.membership_gifts gift
      where gift.email in (
        select lower(users.email) from auth.users users where users.id = account
        union all
        select lower(student.parent_email) from public.tournament_students student
        where student.account_id = account
      )
    ) free where free.until > now()),
    (select max(paid.until) from (
      select member.paid_until as until from public.memberships member
      where member.account_id = account
      union all
      select purchase.paid_until from public.apple_purchases purchase
      where purchase.account_id = account
    ) paid where paid.until > now()),
    case when switch.is_on
      then not exists (select from private.test_accounts test where test.account_id = account)
      else coalesce(account = any (switch.testers), false)
    end,
    switch.is_on,
    coalesce(account = any (switch.owners), false),
    switch.prints_locked
  from private.membership_switch switch;
$$;

revoke execute on function
  private.test_account_link(text, text, text),
  private.make_test_account(text[], integer, text, integer, text, text),
  private.test_questions(integer, integer, boolean),
  private.add_test_history(uuid, uuid, integer),
  private.delete_test_accounts(boolean),
  private.keep_test_accounts_out(),
  private.keep_test_accounts_quiet(),
  private.keep_test_accounts_from_paying()
from public, anon, authenticated, service_role;

select cron.schedule('delete-test-accounts', '42 * * * *', 'select private.delete_test_accounts()');
