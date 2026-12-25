-- Students of weekend tournaments, one for each account, signed up by a parent, and their tests.
-- These replace `students` and `contest_entries`, which nothing uses any more. They are empty and can
-- be dropped. The Edge Function `contest` writes and reads both tables with the service key.
-- To undo: drop table public.tournament_entries, public.tournament_students;

create table public.tournament_students (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null unique references auth.users (id) on delete cascade,
  name text not null check (name = btrim(name) and char_length(name) between 2 and 40),
  grade smallint not null check (grade between 1 and 12),
  parent_email text not null check (char_length(parent_email) <= 200),
  -- Only in the parent's email. Whoever has it may say yes, or delete the student.
  token uuid not null unique default gen_random_uuid(),
  -- How often we sent the first email, and when last.
  asks smallint not null default 0,
  asked_at timestamptz,
  -- When the parent said yes. Without that, the function deletes the row after 7 days.
  agreed_at timestamptz,
  -- The email service's id of the second email.
  confirm_mail text,
  signed_up_at timestamptz not null default now()
);
comment on table public.tournament_students is
  'Children in tournaments. Delete a row to delete everything we keep about one.';

create table public.tournament_entries (
  id uuid primary key default gen_random_uuid(),
  contest_id uuid not null references public.contests (id) on delete restrict,
  student_id uuid not null references public.tournament_students (id) on delete cascade,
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
create index tournament_entries_student_id_idx on public.tournament_entries (student_id);

-- No rules, so only the service key gets in.
alter table public.tournament_students enable row level security;
alter table public.tournament_entries enable row level security;
revoke all on public.tournament_students, public.tournament_entries from anon, authenticated;
