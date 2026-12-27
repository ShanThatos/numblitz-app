-- Grades 3 to 5 compete in general math too (the owner's wish of December 27, 2026), from the first
-- competition on. Their test has 50 questions with five choices in 40 minutes, like the one for grades
-- 6 to 8, and the function `contest` could make it already. Each new test is hidden until someone has
-- read its questions.
--
-- To undo: hide the rows with event 'math' and level 'elementary', and delete those that nobody has
-- started. Then put back `add_competitions` from `hold_competitions_friday_and_saturday` and the check
-- `contests_math_level_check` from `let_each_competition_choose_its_tests`.

alter table public.contests drop constraint contests_math_level_check;

-- As before, with one more test.
create or replace function private.add_competitions() returns void
language sql
set search_path = ''
as $$
  insert into public.contests
    (title, event, level, minutes, opens_at, closes_at, results_at, members_only)
  select
    'Weekly competition',
    test.event,
    test.level,
    test.minutes,
    hours.opens,
    hours.ends - make_interval(mins => test.minutes),
    hours.ends + interval '10 seconds',
    false
  from generate_series(7, 34) as ahead
  cross join lateral (
    select (now() at time zone 'America/Chicago')::date + ahead as day
  ) as days
  cross join lateral private.competition_hours(days.day) as hours
  cross join (values
    ('number_sense', 'elementary', 10),
    ('number_sense', 'middle', 10),
    ('math', 'elementary', 40),
    ('math', 'middle', 40)
  ) as test (event, level, minutes)
  where extract(isodow from day) = 5
    and test.event = any (coalesce(
      (select chosen.tests from private.competition_days chosen where chosen.day = days.day),
      '{number_sense,math}'
    ))
    and not exists (
      select from public.contests as other
      where other.event = test.event
        and other.level = test.level
        and other.opens_at = hours.opens
        -- Those with testers are only for trying things out.
        and other.testers = '{}'
    )
  order by day;
$$;

-- The competitions that are planned already, also the one in less than a week, which
-- `add_competitions` leaves alone.
insert into public.contests
  (title, event, level, minutes, opens_at, closes_at, results_at, members_only)
select title, event, 'elementary', minutes, opens_at, closes_at, results_at, members_only
from public.contests
where event = 'math' and level = 'middle' and testers = '{}' and opens_at > now()
order by opens_at;
