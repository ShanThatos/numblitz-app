-- General math practice tests for members: 50 questions with five choices, in 40 minutes.
-- The Edge Function `contest` makes them. A student can have one of each subject running.
-- To undo: delete the entries whose subject is math, make the index as it was in
-- allow_practice_tests, then drop both columns. The old function ignores them.
alter table public.tournament_entries
  add column subject text not null default 'number_sense'
    check (subject in ('number_sense', 'math'));

comment on column public.tournament_entries.contest_id is
  'Null for a practice test. The Edge Function `contest` keeps only the latest 10 of each subject for each student.';

create unique index tournament_entries_one_running_practice_each
  on public.tournament_entries (student_id, subject)
  where contest_id is null and finished_at is null;
drop index public.tournament_entries_one_running_practice;

-- Where a version comes on a general math test. A row with only this is never in number sense tests.
alter table public.trick_versions
  add column math int2[]
    check (cardinality(math) = 2 and 1 <= math[1] and math[1] <= math[2] and math[2] <= 50);
comment on column public.trick_versions.math is
  'The first and last question of a general math test that it suits, or null if it is never there.';
