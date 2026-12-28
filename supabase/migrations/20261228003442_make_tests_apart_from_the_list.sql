-- Opening Compete used to make the questions of all new contests in the same request. That can take
-- more computing time than Supabase allows, and then nobody could open the list. Now this hourly job
-- has the function `contest` make them, one test each hour. New tests are added four weeks ahead, so
-- there is time. Until then a contest isn't listed.
--
-- New contests are no longer added on Fridays and Saturdays, while a competition is open. The days
-- are those of UTC, and at 11:10 it is the same day in Texas.
--
-- To undo: select cron.unschedule('make-tests'); and
--   select cron.schedule('add-competitions', '10 11 * * *', 'select private.add_competitions()');
-- The function must then also be one that makes the questions when it is asked for the list.
select cron.schedule('make-tests', '17 * * * *', $$
  select extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
  select status from extensions.http_post('https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/contest/make', '{}', 'application/json');
$$);

select cron.schedule('add-competitions', '10 11 * * 0-4', 'select private.add_competitions()');
