-- How long a student spent on each question of a competition or practice test, so that the results
-- can show which ones took long. The app counts it, and the Edge Function `contest` saves it.
-- It is deleted together with the answers.
-- To undo: put back the `contest` from before, then drop the column.
alter table public.tournament_entries
  add column seconds jsonb not null default '[]'::jsonb;
comment on column public.tournament_entries.seconds is
  'Seconds for each question, in order. Empty for tests from before December 27, 2026, or from older apps.';
