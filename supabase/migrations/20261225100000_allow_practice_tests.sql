-- A practice test is an entry without a contest: only its student takes it, at any time.
-- To undo: delete the entries without a contest, drop the index, and set contest_id not null again.
alter table public.tournament_entries alter column contest_id drop not null;

comment on column public.tournament_entries.contest_id is
  'Null for a practice test. The Edge Function `contest` keeps only the latest 10 of each student.';

-- So that two taps at once don't start two.
create unique index tournament_entries_one_running_practice
  on public.tournament_entries (student_id)
  where contest_id is null and finished_at is null;
