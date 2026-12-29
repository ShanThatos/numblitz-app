-- Competitions are for members only, from now on and for good (the owner's wish of December 29, 2026).
-- Whoever wants to try one without paying gets a membership code or a gift from the owner. Reminders
-- reach only students who can take part (`private.can_compete`), so nothing changes there.
--
-- To undo: `update public.contests set members_only = false where opens_at > now()`, and put
-- `false` back in `add_competitions`.

update public.contests set members_only = true
where testers = '{}' and results_at > now() and not members_only;

-- As before, but for members.
create or replace function private.add_competitions() returns void
language sql
set search_path = ''
as $$
  insert into public.contests
    (title, event, level, minutes, opens_at, closes_at, results_at, members_only)
  select
    'Weekly Competition',
    test.event,
    test.level,
    test.minutes,
    hours.opens,
    hours.ends - make_interval(mins => test.minutes),
    hours.ends + interval '10 seconds',
    true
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
