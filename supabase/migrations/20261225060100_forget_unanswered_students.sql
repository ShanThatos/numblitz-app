-- US law wants what we collected to ask a parent deleted when no answer comes.
-- The emails say 7 days: DAYS_TO_ANSWER in supabase/functions/contest/mail.ts, in numblitz-server.
-- To undo: select cron.unschedule('forget-unanswered-students');

create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule(
  'forget-unanswered-students',
  '17 * * * *',
  $$delete from public.students
    where agreed_at is null and coalesce(asked_at, created_at) < now() - interval '7 days'$$
);
