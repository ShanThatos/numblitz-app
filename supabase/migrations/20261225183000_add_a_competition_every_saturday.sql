-- A competition every Saturday, 9 AM to 5 PM in Texas, without anyone having to remember it. Every
-- day a job adds the missing tests of the Saturdays that are 1 to 5 weeks ahead. They are hidden,
-- and the hourly job `contest-chores` makes their questions. They show only once someone has read all
-- the questions and set `hidden` to false, so a Saturday that nobody has read doesn't open.
--
-- To skip a Saturday, leave its rows hidden: deleted ones come back.
-- To undo: select cron.unschedule('add-competitions'); drop function private.add_competitions();
create function private.add_competitions() returns void
language sql
set search_path = ''
as $$
  insert into public.contests
    (title, level, minutes, opens_at, closes_at, results_at, members_only)
  select
    'Saturday competition',
    levels.level,
    10,
    (day + time '09:00') at time zone 'America/Chicago',
    -- The last start. The last answers may arrive 10 seconds late.
    (day + time '16:50') at time zone 'America/Chicago',
    (day + time '17:00:10') at time zone 'America/Chicago',
    false
  from generate_series(7, 34) as ahead
  cross join lateral (
    select (now() at time zone 'America/Chicago')::date + ahead as day
  ) as days
  cross join unnest(array['elementary', 'middle']) as levels (level)
  where extract(isodow from day) = 6
    and not exists (
      select from public.contests as other
      where other.level = levels.level
        and other.opens_at = (day + time '09:00') at time zone 'America/Chicago'
        -- Those with testers are only for trying things out.
        and other.testers = '{}'
    )
  order by day;
$$;
revoke all on function private.add_competitions() from public;

select private.add_competitions();
select cron.schedule('add-competitions', '10 11 * * *', 'select private.add_competitions()');
