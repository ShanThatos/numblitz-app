-- What a member got right and wrong in "Practice my mistakes", which decides when a trick leaves
-- their list. Only the trick and right or wrong are kept, not the questions. The Edge Function
-- `contest` in numblitz-server writes and reads it with the service key.
-- To undo: drop table public.mistake_practices;

create table public.mistake_practices (
  id bigint primary key generated always as identity,
  student_id uuid not null references public.tournament_students (id) on delete cascade,
  -- By the clock of the device. It only tells whether the same practice was sent twice.
  started_at timestamptz not null,
  saved_at timestamptz not null default now(),
  -- Such as [["multiplying_by_15", true], ["roman_numerals", false]], in the order asked.
  marks jsonb not null check (jsonb_array_length(marks) between 1 and 50),
  unique (student_id, started_at)
);

-- No rules, so only the service key gets in.
alter table public.mistake_practices enable row level security;
revoke all on public.mistake_practices from anon, authenticated;
