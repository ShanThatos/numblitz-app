-- A competition now runs from Friday 9 AM to Saturday 8 PM Central Time, so that students who go to
-- an in-person contest on Saturday can take part too (the owner's wish of December 27, 2026). Before,
-- it was Saturday, 9 AM to 5 PM. The first one opens on January 1, 2027. Nobody but the owner's own
-- account had signed up, and no email had named the old hours.
--
-- To change the hours, replace private.competition_hours and run the update below again, in one
-- migration and at least three days before the next competition, because reminders start two days
-- before it opens and aren't corrected.
--
-- To undo: move the rows back with the same update and the old hours, then put back
-- `add_competitions` from `add_general_math_to_every_saturday` and `set_competition_tests` from
-- `let_each_competition_choose_its_tests`, and the check that a day is a Saturday.

-- When the competition of a week opens, and when its last test is over.
create function private.competition_hours(friday date, out opens timestamptz, out ends timestamptz)
language sql stable
set search_path = ''
as $$
  select (friday + time '09:00') at time zone 'America/Chicago',
    (friday + 1 + time '20:00') at time zone 'America/Chicago';
$$;
revoke all on function private.competition_hours(date) from public;

update public.contests contest
set title = 'Weekly competition',
  opens_at = hours.opens,
  -- The last start, so that every test is over at the end.
  closes_at = hours.ends - make_interval(mins => contest.minutes),
  -- The last answers may arrive 10 seconds late.
  results_at = hours.ends + interval '10 seconds'
from public.contests old
cross join lateral private.competition_hours(
  date_trunc('week', old.opens_at at time zone 'America/Chicago')::date + 4
) hours
where old.id = contest.id
  and contest.opens_at > now()
  -- Those with testers are only for trying things out.
  and contest.testers = '{}';

-- The day is the Friday now. Nobody had chosen tests for a Saturday yet.
alter table private.competition_days
  drop constraint competition_days_day_check,
  add constraint competition_days_day_check check (extract(isodow from day) = 5);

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

-- As before, but for the Friday that a competition opens:
--   select private.set_competition_tests('2027-02-05', '{number_sense}');
drop function private.set_competition_tests(date, text[]);
create function private.set_competition_tests(friday date, chosen text[]) returns void
language plpgsql
set search_path = ''
as $$
declare
  opens constant timestamptz := (private.competition_hours(friday)).opens;
begin
  if friday < (now() at time zone 'America/Chicago')::date + 7 then
    raise exception 'Choose the tests at least a week before';
  end if;
  if exists (
    select from public.contests
    where opens_at = opens and testers = '{}' and not hidden and event <> all (chosen)
  ) then
    raise exception 'Families can already see a test that this takes away. Hide it first';
  end if;
  insert into private.competition_days (day, tests) values (friday, chosen)
    on conflict (day) do update set tests = excluded.tests;
  delete from public.contests
    where opens_at = opens and testers = '{}' and hidden and event <> all (chosen);
  perform private.add_competitions();
end;
$$;
revoke all on function private.set_competition_tests(date, text[]) from public;
