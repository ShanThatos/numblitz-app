-- The tutor's own note about a student: what they know, what trips them up and how they learn. It reads the
-- note at the start of each chat and writes it anew when it learned something, only from its chats with them
-- and never from their scores (Shanth's idea, December 28, 2026). `talk.ts` in numblitz-server explains it.
--
-- Only an account with a row here has a note, and none gets one by itself:
--   insert into public.tutor_notes (account_id) values ('<account_id>');
--   delete from public.tutor_notes where account_id = '<account_id>';   turns it off and forgets it
-- It is on trial for Shanth's own account. Before any student gets one, the privacy policy and the parent's
-- permission must say so (`terms` in tutor_access_of asks every parent again), and Shanth has to say yes.
-- Each chat also keeps the note as it was then, in the column `talk` of tutor_chats, so clearing the note
-- doesn't take it out of there.
--
-- To undo: the function `tutor` back on commit ba5c6a6 of numblitz-server, turn_off_tutor from
-- turn_off_tutor_for_parents, then drop the table.
create table public.tutor_notes (
  account_id uuid primary key references auth.users (id) on delete cascade,
  note text not null default '' check (length(note) <= 600),
  updated_at timestamptz not null default now()
);
-- No rules, so only the service key gets in.
alter table public.tutor_notes enable row level security;
revoke all on public.tutor_notes from anon, authenticated;
grant select, insert, update, delete on public.tutor_notes to service_role;

-- As before, and the note goes too.
create or replace function private.turn_off_tutor(account uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.tutor_turned_off (account_id) values (account) on conflict do nothing;
  delete from public.tutor_codes where account_id = account;
  delete from public.tutor_permissions where account_id = account;
  -- Their photos go with them.
  delete from public.tutor_chats where account_id = account;
  delete from public.tutor_notes where account_id = account;
end;
$$;
