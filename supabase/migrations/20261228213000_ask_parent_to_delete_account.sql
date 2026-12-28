-- Where a parent gave us an email address, for competitions or the tutor, deleting the account takes a code
-- from that address, so that no student does it alone (the owner's wish, December 28, 2026). Accounts
-- without one are deleted as before.
--
-- The function `tutor` emails the code and takes it (`/tutor/delete/…`, permission.ts in numblitz-server),
-- then calls allow_account_deletion. For 15 minutes after that, delete_user deletes the account.
-- When a parent lost the address and we know that it is them, change it first: change_parent_email.
--
-- iPhone apps up to 1.4.0 know no code, and Apple wants the button in them to work, so delete_user still
-- deletes for every iPhone app. Newer app code asks for the code by itself. Once most iPhones have that code,
-- end this: leave the line with "CFNetwork" out of delete_user.
--
-- To undo: delete_user from supabase/test-copy/schema.sql, then drop the other two functions and the table.

create table private.allowed_deletions (
  account_id uuid primary key references auth.users (id) on delete cascade,
  allowed_at timestamptz not null default now()
);
alter table private.allowed_deletions enable row level security;
revoke all on private.allowed_deletions from public, anon, authenticated;

create function public.allow_account_deletion(account uuid)
returns void
language sql security definer set search_path = ''
as $$
  insert into private.allowed_deletions (account_id) values (account)
  on conflict (account_id) do update set allowed_at = now();
$$;
revoke all on function public.allow_account_deletion(uuid) from public, anon, authenticated;
grant execute on function public.allow_account_deletion(uuid) to service_role;

-- The address that gets the code, or null if deleting takes none. Apple's reviewers must be able to delete
-- their accounts, and nobody reads the emails to those.
create function public.my_deletion_email()
returns text
language sql stable security definer set search_path = ''
as $$
  select email from public.my_parent_email() email where email not like 'delivered+review-%@resend.dev';
$$;
revoke all on function public.my_deletion_email() from public, anon;
grant execute on function public.my_deletion_email() to authenticated;

create or replace function public.delete_user()
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_deletion_email() is not null
    and not exists (
      select from private.allowed_deletions
      where account_id = auth.uid() and allowed_at > now() - interval '15 minutes'
    )
    and coalesce(current_setting('request.headers', true)::json ->> 'user-agent', '') not like 'NumBlitz/% CFNetwork/%'
  then
    raise exception 'A parent has to agree' using errcode = 'PT403';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;
