-- The owner's yes of December 25, 2026: general math is part of every free Saturday competition from
-- January 2, 2027, and families may see it. Each new test is still hidden until someone has read its
-- questions.
--
-- For a Saturday with number sense only, at least a week before:
--   select private.set_competition_tests('2027-02-06', '{number_sense}');
--
-- To undo: hide the rows with event 'math' that nobody has started, then put back `add_competitions`
-- and the rule `general_math_stays_hidden` from `let_each_competition_choose_its_tests`.

-- As before, but a Saturday that nobody chose for has both.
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
      '{number_sense,math}'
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

alter table public.contests drop constraint general_math_stays_hidden;

select private.add_competitions();
