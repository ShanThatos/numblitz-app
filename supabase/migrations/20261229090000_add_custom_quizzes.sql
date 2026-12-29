-- Custom quizzes to take on screen (the owner's wish, December 29, 2026): up to 20 problems of at most 5
-- topics that a member picks. What was picked is saved, so that a parent can prepare a quiz for later, and
-- each time it is taken the Edge Function `contest` of numblitz-server makes new questions.
-- To undo: put back the `contest` from before, then
--   drop table public.custom_quiz_entries, public.custom_quizzes;

create table public.custom_quizzes (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  -- [{ "name": "squares", "count": 10 }], in the order of the page.
  topics jsonb not null,
  -- For elementary school the problems are only those that its tests could ask.
  level text not null check (level in ('elementary', 'middle')),
  shuffled boolean not null,
  created_at timestamptz not null default now()
);
create index custom_quizzes_account_id_idx on public.custom_quizzes (account_id, created_at desc);

-- Each time that a student took one.
create table public.custom_quiz_entries (
  id uuid primary key default gen_random_uuid(),
  quiz_id uuid not null references public.custom_quizzes (id) on delete cascade,
  student_id uuid not null references public.tournament_students (id) on delete cascade,
  -- With the answers, so nobody but the Edge Function may read this table.
  questions jsonb not null,
  length smallint generated always as (jsonb_array_length(questions)) stored,
  answers jsonb not null default '[]',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  -- How many are right.
  correct smallint
);
create index custom_quiz_entries_quiz_id_idx on public.custom_quiz_entries (quiz_id);
create index custom_quiz_entries_student_id_idx on public.custom_quiz_entries (student_id, finished_at desc);
-- So that two taps at once don't start two.
create unique index custom_quiz_entries_one_open
  on public.custom_quiz_entries (quiz_id, student_id) where finished_at is null;

-- No rules, so only the service key gets in.
alter table public.custom_quizzes enable row level security;
alter table public.custom_quiz_entries enable row level security;
revoke all on public.custom_quizzes, public.custom_quiz_entries from anon, authenticated;
grant all on public.custom_quizzes, public.custom_quiz_entries to service_role;
