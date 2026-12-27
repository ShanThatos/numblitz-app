-- A tutor for competition math that is being tried out. Only the accounts in `private.tutor_setup`
-- have it, and no student may. The Edge Function `tutor` in numblitz-server reads and writes it.
--
-- Not in git: how the tutor teaches (`instructions`), and whose accounts have it (`accounts`).
-- Another model is only another name: update private.tutor_setup set model = '…';
-- To turn it off: update private.tutor_setup set accounts = '{}';
-- To undo: delete the function `tutor`, then drop the two functions and three tables made here.

-- In `private`, so that the Edge Function can't change who has it or how often it may ask.
create table private.tutor_setup (
  only_row boolean primary key default true check (only_row),
  accounts uuid[] not null default '{}',
  model text not null,
  instructions text not null default '',
  -- How many questions the model may be asked in a day, by all together. One message takes 1 to 7.
  most_a_day integer not null default 200 check (most_a_day >= 0)
);
insert into private.tutor_setup (model) values ('anthropic/claude-haiku-5.5');

create table private.tutor_questions (
  day date primary key,
  asked integer not null
);
revoke all on private.tutor_setup, private.tutor_questions from public, anon, authenticated;

create table public.tutor_chats (
  id uuid primary key,
  account_id uuid not null references auth.users (id) on delete cascade,
  -- The problem with its answer, which the student must not see.
  notes jsonb,
  messages jsonb not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index tutor_chats_account_id_idx on public.tutor_chats (account_id, updated_at desc);
-- No rules, so only the service key gets in.
alter table public.tutor_chats enable row level security;
revoke all on public.tutor_chats from anon, authenticated;
grant select, insert, update, delete on public.tutor_chats to service_role;

-- No row for an account that doesn't have the tutor.
create function public.tutor_setup_of(account uuid)
returns table (model text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select setup.model, setup.instructions from private.tutor_setup setup
  where account = any (setup.accounts);
$$;

-- Counts one question to the model, unless today's are used up. The day is the one in Texas.
create function public.count_tutor_question(account uuid)
returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  most integer;
begin
  select setup.most_a_day into most from private.tutor_setup setup
  where account = any (setup.accounts);
  if most is null or most = 0 then return false; end if;
  insert into private.tutor_questions as today (day, asked)
  values ((now() at time zone 'America/Chicago')::date, 1)
  on conflict (day) do update set asked = today.asked + 1 where today.asked < most;
  return found;
end;
$$;

revoke execute on function public.tutor_setup_of(uuid), public.count_tutor_question(uuid)
  from public, anon, authenticated;
grant execute on function public.tutor_setup_of(uuid), public.count_tutor_question(uuid)
  to service_role;
