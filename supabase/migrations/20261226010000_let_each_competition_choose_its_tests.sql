-- A competition is all the rows of `contests` that open at the same time, one for each test. Each
-- competition can now have number sense, general math or both. `event` says which test a row is.
--
-- To choose, at least a week before:
--   select private.set_competition_tests('2027-02-06', '{number_sense,math}');
-- A Saturday that nobody chose for has number sense only, as before.
--
-- GENERAL MATH STAYS HIDDEN. The owner wants to say when families may see it. Until then the rule
-- `general_math_stays_hidden` refuses to show it, and only a contest's `testers` can use it. After
-- the owner's yes: alter table public.contests drop constraint general_math_stays_hidden;
--
-- To undo: delete the rows with event 'math', put back `add_competitions` from the migration
-- `add_a_competition_every_saturday` and `claim_competition_mail` from `add_memberships` (drop it
-- first), with the function `contest` from before, then drop private.competition_days,
-- private.set_competition_tests and private.can_compete.

alter table public.contests
  drop constraint contests_questions_check,
  add constraint contests_questions_check
    check (jsonb_array_length(questions) = case event when 'math' then 50 else 80 end),
  add constraint contests_event_check check (event in ('number_sense', 'math')),
  -- General math has one test, for grades 6 to 8.
  add constraint contests_math_level_check check (event <> 'math' or level = 'middle'),
  add constraint general_math_stays_hidden check (event <> 'math' or hidden);

create table private.competition_days (
  day date primary key check (extract(isodow from day) = 6),
  tests text[] not null
    check (tests <> '{}' and tests <@ array['number_sense', 'math'])
);

-- As before, but with the tests that were chosen for each Saturday.
create or replace function private.add_competitions() returns void
language sql
set search_path = ''
as $$
  insert into public.contests
    (title, event, level, minutes, opens_at, closes_at, results_at, members_only)
  select
    'Saturday competition',
    test.event,
    test.level,
    test.minutes,
    (day + time '09:00') at time zone 'America/Chicago',
    -- The last start, so that every test is over by 5. The last answers may arrive 10 seconds late.
    (day + time '17:00') at time zone 'America/Chicago' - make_interval(mins => test.minutes),
    (day + time '17:00:10') at time zone 'America/Chicago',
    false
  from generate_series(7, 34) as ahead
  cross join lateral (
    select (now() at time zone 'America/Chicago')::date + ahead as day
  ) as days
  cross join (values
    ('number_sense', 'elementary', 10),
    ('number_sense', 'middle', 10),
    ('math', 'middle', 40)
  ) as test (event, level, minutes)
  where extract(isodow from day) = 6
    and test.event = any (coalesce(
      (select chosen.tests from private.competition_days chosen where chosen.day = days.day),
      '{number_sense}'
    ))
    and not exists (
      select from public.contests as other
      where other.event = test.event
        and other.level = test.level
        and other.opens_at = (day + time '09:00') at time zone 'America/Chicago'
        -- Those with testers are only for trying things out.
        and other.testers = '{}'
    )
  order by day;
$$;

-- Chooses the tests of one Saturday. New ones are hidden until someone has read their questions.
create function private.set_competition_tests(saturday date, chosen text[]) returns void
language plpgsql
set search_path = ''
as $$
declare
  opens constant timestamptz := (saturday + time '09:00') at time zone 'America/Chicago';
begin
  if saturday < (now() at time zone 'America/Chicago')::date + 7 then
    raise exception 'Choose the tests at least a week before';
  end if;
  if exists (
    select from public.contests
    where opens_at = opens and testers = '{}' and not hidden and event <> all (chosen)
  ) then
    raise exception 'Families can already see a test that this takes away. Hide it first';
  end if;
  insert into private.competition_days (day, tests) values (saturday, chosen)
    on conflict (day) do update set tests = excluded.tests;
  delete from public.contests
    where opens_at = opens and testers = '{}' and hidden and event <> all (chosen);
  perform private.add_competitions();
end;
$$;

-- Whether a student will be able to take a test when it opens.
create function private.can_compete(student public.tournament_students, contest public.contests)
returns boolean
language sql stable
set search_path = ''
as $$
  select (not contest.hidden or student.account_id = any (contest.testers))
    -- The same grades as `GRADES` in handler.ts.
    and student.grade between case contest.level when 'elementary' then 1 else 6 end
                          and case contest.level when 'elementary' then 5 else 8 end
    and (not contest.members_only or exists (
      select from public.membership_of(student.account_id) member
      where greatest(member.free_until, member.paid_until) > contest.opens_at
        -- A payment renews by itself, unless it was canceled.
        or member.paid_until is not null and not exists (
          select from public.memberships paid
          where paid.account_id = student.account_id and paid.ends_at <= contest.opens_at
        )
    ));
$$;
revoke all on function
  private.set_competition_tests(date, text[]),
  private.can_compete(public.tournament_students, public.contests)
from public;

-- As before, but one email for each competition, however many tests it has, which names them all.
drop function public.claim_competition_mail();
create function public.claim_competition_mail()
returns table (
  student_id uuid, contest_id uuid, kind text, name text, parent_email text, mail_token uuid,
  opens_at timestamptz, tests jsonb
)
language plpgsql security definer set search_path = ''
as $$
declare
  switch private.competition_mail_switch;
  picked record;
begin
  -- One at a time, or two calls at once could go over the limit.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('competition_mail'));
  select * into strict switch from private.competition_mail_switch;
  if (select count(*) from public.competition_mail mail
      where mail.claimed_at >= date_trunc('day', now(), 'UTC')) >= switch.most_a_day then
    return;
  end if;

  select student.id as student, contest.id as contest, contest.opens_at as opens, due.kind
  into picked
  from public.tournament_students student
  join public.contests contest
    on not contest.hidden or student.account_id = any (contest.testers)
  cross join lateral (
    select 'results' as kind
    where now() >= contest.results_at and now() < contest.results_at + interval '2 days'
      and exists (
        select from public.tournament_entries entry
        where entry.student_id = student.id and entry.contest_id = contest.id
      )
    union all
    select 'reminder'
    where now() >= contest.opens_at - interval '2 days'
      -- Not on the day itself (in UTC, like the mail service's limit): then families need codes.
      and now() < date_trunc('day', contest.opens_at, 'UTC')
      and private.can_compete(student, contest)
  ) due
  where student.agreed_at is not null
    and student.mail_stopped_at is null
    and (switch.is_on or student.parent_email like '%@resend.dev')
    and not exists (
      select from public.competition_mail mail
      join public.contests mailed on mailed.id = mail.contest_id
      where mail.student_id = student.id and mail.kind = due.kind
        and mailed.opens_at = contest.opens_at
    )
  order by due.kind desc, student.agreed_at, student.id
  limit 1;
  if not found then return; end if;

  insert into public.competition_mail (student_id, contest_id, kind)
  values (picked.student, picked.contest, picked.kind);
  return query
    select student.id, picked.contest, picked.kind, student.name, student.parent_email,
      student.mail_token, picked.opens, (
        select jsonb_agg(
          jsonb_build_object(
            'subject', contest.event, 'closes_at', contest.closes_at, 'minutes', contest.minutes
          )
          order by contest.event desc
        )
        from public.contests contest
        where contest.opens_at = picked.opens and private.can_compete(student, contest)
      )
    from public.tournament_students student
    where student.id = picked.student;
end;
$$;
revoke all on function public.claim_competition_mail() from public, anon, authenticated;
grant execute on function public.claim_competition_mail() to service_role;
