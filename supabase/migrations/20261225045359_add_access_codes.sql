-- Free access to the membership, without paying. An access code gives it to a limited number of
-- students until a date, and `free_until` gives it to one student. It just ends then.
-- To give more time, move the date. To stop a code, set `off`: students who already used it keep
-- their access until the date.
-- To undo: drop the table and the four columns.

create table public.access_codes (
  -- 8 random letters and digits, shown to people as "7KQ4-XWPD".
  code text primary key check (code ~ '^[A-Z0-9]{8}$'),
  -- Whom it is for. Only we see this.
  note text not null,
  free_until timestamptz not null,
  places integer not null check (places > 0),
  "off" boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.tournament_students
  add column free_until timestamptz,
  add column access_code text references public.access_codes (code),
  -- Wrong codes since `tried_at`, so that nobody can guess one.
  add column code_tries smallint not null default 0,
  add column tried_at timestamptz;
create index tournament_students_access_code_idx on public.tournament_students (access_code);

-- No rules, so only the service key gets in.
alter table public.access_codes enable row level security;
revoke all on public.access_codes from anon, authenticated;
