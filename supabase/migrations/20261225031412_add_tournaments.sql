-- Weekend tournaments. The Edge Function `contest` in numblitz-server makes, times and grades
-- the tests with the service key, which skips these rules.
-- To undo: drop table public.contest_entries, public.students, public.contests;

create table public.contests (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  -- Other events, such as general math, can follow.
  event text not null default 'number_sense',
  level text not null check (level in ('elementary', 'middle')),
  -- The trick for each question. See supabase/plan_contest.ts in numblitz-server.
  plan jsonb not null check (jsonb_array_length(plan) between 1 and 80),
  minutes smallint not null default 10 check (minutes between 1 and 60),
  opens_at timestamptz not null,
  closes_at timestamptz not null check (closes_at > opens_at),
  results_at timestamptz not null,
  hidden boolean not null default true,
  -- Accounts that can use the contest while it is hidden.
  testers uuid[] not null default '{}',
  members_only boolean not null default true,
  -- Someone can start just before it closes, and still gets the whole time.
  check (results_at > closes_at + make_interval(mins => minutes))
);

-- Children, added by a parent. Keep nothing here that says who the child is.
create table public.students (
  id uuid primary key default gen_random_uuid(),
  parent_id uuid not null references auth.users (id) on delete cascade,
  nickname text not null check (nickname = btrim(nickname) and char_length(nickname) between 2 and 20),
  grade smallint not null check (grade between 1 and 12),
  created_at timestamptz not null default now()
);
create index students_parent_id_idx on public.students (parent_id);

create table public.contest_entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete restrict,
  student_id uuid not null references public.students (id) on delete cascade,
  -- With the answers, so nobody but the Edge Function may read this table.
  questions jsonb not null,
  answers jsonb not null default '[]',
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  score smallint,
  correct smallint,
  missed smallint,
  unique (contest_id, student_id)
);
create index contest_entries_student_id_idx on public.contest_entries (student_id);

alter table public.contests enable row level security;
alter table public.students enable row level security;
alter table public.contest_entries enable row level security;

revoke all on public.contests, public.students, public.contest_entries from anon, authenticated;
-- The plan stays private: it would tell which tricks to practice.
grant select (id, title, event, level, minutes, opens_at, closes_at, results_at, members_only)
  on public.contests to anon, authenticated;
grant select on public.students to authenticated;

create policy "Contests are public once shown." on public.contests
  for select using (not hidden);
-- Nobody can add a student yet, because a parent's consent has to come first.
create policy "Parents can see their own students." on public.students
  for select to authenticated using ((select auth.uid()) = parent_id);
