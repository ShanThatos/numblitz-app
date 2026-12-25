-- Codes emailed to parents. Entering one signs a child up for the competitions, or signs in.
-- The name and email are here only until then: the Edge Function `contest` deletes rows after a day.
-- To undo: drop table public.tournament_codes;

create table public.tournament_codes (
  id uuid primary key,
  email text not null check (char_length(email) <= 200),
  -- Of the id and the code together.
  hash text not null,
  tries smallint not null default 0,
  sent_at timestamptz not null default now(),
  -- Who asked for it, if they were signed in.
  account_id uuid references auth.users (id) on delete cascade,
  -- The child to sign up. Empty when the code only signs in.
  name text check (name = btrim(name) and char_length(name) between 2 and 40),
  grade smallint check (grade between 1 and 12)
);
create index tournament_codes_email_idx on public.tournament_codes (email, sent_at desc);
create index tournament_codes_account_id_idx on public.tournament_codes (account_id);

-- No rules, so only the service key gets in.
alter table public.tournament_codes enable row level security;
revoke all on public.tournament_codes from anon, authenticated;
