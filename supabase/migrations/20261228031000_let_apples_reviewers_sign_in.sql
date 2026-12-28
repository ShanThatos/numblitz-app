-- Apple's reviewers try each version of the iPhone app, and can't read a code from our emails. An address
-- in private.review_sign_ins gets the code written there instead of a random one, until `ends_at`. Only
-- addresses of Resend's that reach nobody can be here, so no family's account can ever have such a code.
-- The limits of all codes hold: 5 a day for an address, and 5 tries for each.
--
--   insert into private.review_sign_ins values ('delivered+…@resend.dev', '<6 random digits>', now() + interval '14 days');
-- Never put a code in git. To end it at once: delete the row. Then delete the account too.
--
-- To undo: drop trigger use_review_code on public.tournament_codes; drop function private.use_review_code();
-- drop table private.review_sign_ins; drop function public.take_review_note(uuid); drop table private.review_notes;

create table private.review_sign_ins (
  email text primary key check (email ~ '^delivered\+[a-z0-9-]+@resend\.dev$'),
  code text not null check (code ~ '^\d{6}$'),
  ends_at timestamptz not null check (ends_at < now() + interval '60 days')
);
revoke all on private.review_sign_ins from public, anon, authenticated, service_role;

create function private.use_review_code()
returns trigger
language plpgsql security definer set search_path = ''
as $$
declare
  given text := (select r.code from private.review_sign_ins r where r.email = new.email and r.ends_at > now());
begin
  -- As `hashOf` in the function `contest` writes it.
  if given is not null then
    new.hash := encode(extensions.digest(new.id::text || ' ' || given, 'sha256'), 'base64');
  end if;
  return new;
end;
$$;
revoke execute on function private.use_review_code() from public, anon, authenticated;
create trigger use_review_code before insert on public.tournament_codes
  for each row execute function private.use_review_code();

-- Our note to the reviewers has those codes, so it can't be in git either. The Expo workflow that sends a
-- version to Apple fetches it here, by an id that works once and soon ends. If someone else was faster,
-- the workflow stops: then change the codes.
--   insert into private.review_notes (note, account, password) values (…) returning id;
create table private.review_notes (
  id uuid primary key default gen_random_uuid(),
  note text not null,
  -- Of the account that Apple's form has room for. The note has the others.
  account text not null,
  password text not null,
  ends_at timestamptz not null default now() + interval '30 minutes'
);
revoke all on private.review_notes from public, anon, authenticated, service_role;

-- Meant to be open to everyone: the workflow has only the app's public key. Without the random id of a note
-- it gives nothing, and there is a note only in the minutes of a submission.
create function public.take_review_note(note_id uuid)
returns table (note text, account text, password text)
language sql security definer set search_path = ''
as $$
  delete from private.review_notes found where found.id = note_id and found.ends_at > now()
  returning found.note, found.account, found.password;
$$;
revoke execute on function public.take_review_note(uuid) from public, authenticated;
grant execute on function public.take_review_note(uuid) to anon;
