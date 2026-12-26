-- The PDFs of printed tests, stored when a test is made (the owner's wish, December 2026). The
-- website draws them, and the Edge Function `contest` of numblitz-server stores them for the account
-- that made the test. They are deleted with the test, and so with the account.
-- A missing file is drawn and stored at its next download, so any row can be deleted without harm.
-- To undo: drop table public.printed_files; drop function private.forget_printed_solutions() cascade;

create table public.printed_files (
  test_id uuid not null references public.printed_tests (id) on delete cascade,
  file text not null check (file in ('test', 'key', 'all')),
  -- Zipped, as base64.
  pdf text not null check (length(pdf) <= 400000),
  created_at timestamptz not null default now(),
  primary key (test_id, file)
);
-- No rules, so only the service key gets in.
alter table public.printed_files enable row level security;
revoke all on public.printed_files from anon, authenticated;

-- Corrected steps must reach the solutions that are stored already.
create function private.forget_printed_solutions() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' and new.code is not distinct from old.code then
    return null;
  end if;
  delete from public.printed_files as f
  using public.printed_tests as t, public.mathgen_models as m
  where m.id = coalesce(new.model_id, old.model_id)
    and t.id = f.test_id
    and f.file <> 'test'
    and t.questions @> jsonb_build_array(jsonb_build_object('name', m.name));
  return null;
end $$;
revoke all on function private.forget_printed_solutions() from public;

create trigger forget_printed_solutions
after insert or update or delete on public.trick_steps
for each row execute function private.forget_printed_solutions();
