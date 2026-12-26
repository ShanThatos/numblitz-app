-- The progress page draws a student's scores over time, but we keep only the latest 10 practice
-- tests of each subject. Of each older one we now keep the date and the score, and nothing else.
-- To undo: drop function forget_practices and table practice_scores.

create table public.practice_scores (
  id uuid primary key default gen_random_uuid(),
  student_id uuid not null references public.tournament_students (id) on delete cascade,
  subject text not null check (subject in ('number_sense', 'math')),
  taken_at timestamptz not null,
  score smallint not null
);
comment on table public.practice_scores is
  'Practice tests whose questions and answers are deleted. Only the Edge Function contest reads it.';
create index practice_scores_student on public.practice_scores (student_id, taken_at);
alter table public.practice_scores enable row level security;
revoke all on public.practice_scores from anon, authenticated;

-- One step, so that no test is lost or counted twice.
create function public.forget_practices(entries uuid[])
returns void
language sql
security invoker
set search_path to ''
as $$
  with gone as (
    delete from public.tournament_entries
    where id = any (entries) and contest_id is null
    returning student_id, subject, started_at, score, answers
  )
  insert into public.practice_scores (student_id, subject, taken_at, score)
  select student_id, subject, started_at, score
  from gone
  -- A test that was only opened says nothing.
  where score is not null
    and exists (select from jsonb_array_elements_text(answers) as answer where answer <> '');
$$;
revoke all on function public.forget_practices from public, anon, authenticated;
grant execute on function public.forget_practices to service_role;
