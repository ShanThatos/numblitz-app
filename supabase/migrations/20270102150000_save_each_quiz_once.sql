-- When a quiz started, by the clock of the device that sends its score. An app
-- that never heard back sends the score again, and this keeps it from counting
-- twice. Older scores have none.
--
-- To undo: drop index public.scores_each_quiz_once;
--          alter table public.scores drop column started_at;

alter table public.scores add column started_at timestamptz;
create unique index scores_each_quiz_once
  on public.scores (user_id, model_id, started_at);
