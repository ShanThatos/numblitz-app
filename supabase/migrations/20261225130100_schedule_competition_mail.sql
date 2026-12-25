-- Every hour, lets the function `contest` send the emails that are due. The job turns nothing on:
-- while the switch in 20261225130000_add_competition_mail.sql is off, it reaches no family.
-- At 7 past, so that results at 5:00 PM are in the inbox at 5:07.
-- To undo: select cron.unschedule('competition-mail');
select cron.schedule('competition-mail', '7 * * * *', $$
  select extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
  select status from extensions.http_post('https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/contest/mail', '{}', 'application/json');
$$);
