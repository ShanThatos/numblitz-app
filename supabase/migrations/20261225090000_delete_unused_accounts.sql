-- Deletes accounts that nobody used for 12 months, every day. The privacy policy promises it.
-- Used means: signed in, opened NumBlitz while signed in, or saved a quiz, a practice or a test.
-- To pause: select cron.unschedule('delete-unused-accounts');
-- To undo: also drop the trigger, the functions, the table and the schema.

create extension if not exists pg_cron;

-- Not part of the API, so only the database's owner gets in.
create schema private;
revoke all on schema private from public;

-- Sessions are gone after signing out, so the last use has to be remembered.
create table private.account_use (
  account_id uuid primary key references auth.users (id) on delete cascade,
  last_used timestamptz not null,
  -- The owner's own accounts.
  keep boolean not null default false
);

create function private.note_account_use() returns void
language sql set search_path = ''
as $$
  insert into private.account_use (account_id, last_used)
  select id, greatest(
    created_at,
    last_sign_in_at,
    (select max(greatest(created_at, updated_at, refreshed_at at time zone 'utc'))
      from auth.sessions where user_id = users.id),
    (select max(created_at) from public.scores where user_id = users.id),
    (select max(entry.started_at) from public.tournament_entries entry
      join public.tournament_students student on student.id = entry.student_id
      where student.account_id = users.id)
  )
  from auth.users users
  on conflict (account_id) do update
    set last_used = greatest(account_use.last_used, excluded.last_used);
$$;

-- Gives how many it deleted.
create function private.delete_unused_accounts() returns integer
language plpgsql set search_path = ''
as $$
declare
  deleted integer;
begin
  perform private.note_account_use();
  delete from auth.users
  where id in (
    select account_id from private.account_use
    where last_used < now() - interval '12 months' and not keep
  );
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

-- The sign-in log has emails and names, and doesn't go with the account by itself.
create function private.forget_sign_ins() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from auth.audit_log_entries
  where payload ->> 'actor_id' = old.id::text
     or payload -> 'traits' ->> 'user_id' = old.id::text;
  return old;
end;
$$;
revoke all on all functions in schema private from public;

create trigger forget_sign_ins before delete on auth.users
  for each row execute function private.forget_sign_ins();
