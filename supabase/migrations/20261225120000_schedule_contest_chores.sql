-- Every hour, asks the function `contest` for its list. That sends the second emails to parents a
-- day after they agreed, and deletes sign-in codes older than a day.
-- To undo: select cron.unschedule('contest-chores');
select cron.schedule('contest-chores', '37 * * * *', $$
  select extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
  select status from extensions.http_get('https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/contest');
$$);
