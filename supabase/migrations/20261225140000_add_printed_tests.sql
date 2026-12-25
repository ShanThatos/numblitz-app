-- Tests on paper, for teachers and math club sponsors. The Edge Function `contest` of numblitz-server
-- makes them and keeps their questions, so that a test and its answer key can be printed again.
-- Only the accounts in `teachers` can make any. To let one in:
--   insert into public.teachers (account_id, note) values ('<account id>', '<who it is>');
-- To undo: drop table public.printed_tests, public.teachers;

create table public.teachers (
  account_id uuid primary key references auth.users (id) on delete cascade,
  note text not null default '',
  added_at timestamptz not null default now()
);

create table public.printed_tests (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users (id) on delete cascade,
  level text not null check (level in ('elementary', 'middle')),
  -- With the answers, so nobody but the Edge Function may read this table.
  questions jsonb not null,
  created_at timestamptz not null default now()
);
create index printed_tests_account_id_idx on public.printed_tests (account_id, created_at desc);
create index printed_tests_created_at_idx on public.printed_tests (created_at desc);

-- No rules, so only the service key gets in.
alter table public.teachers enable row level security;
alter table public.printed_tests enable row level security;
revoke all on public.teachers, public.printed_tests from anon, authenticated;
