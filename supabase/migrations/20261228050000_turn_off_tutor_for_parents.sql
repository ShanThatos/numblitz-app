-- A parent who doesn't want the tutor emails support@numblitz.app, and we turn it off for that account
-- (Shanth's choice, December 28, 2026). Then no new code can open it. The privacy policy says so too.
--
--   select * from private.tutor_accounts_of('parent@example.com');   finds the student's account
--   select private.turn_off_tutor('<account_id>');   also takes back the permission, and deletes chats and photos
--   select private.turn_on_tutor('<account_id>');    the student can ask a parent for a code again
--
-- Do it only when the email comes from the account's own address or from the parent's.
--
-- To undo: take the line with "off" out of tutor_access_of, then drop the three functions and the table.

create table private.tutor_turned_off (
  account_id uuid primary key references auth.users (id) on delete cascade,
  turned_off_at timestamptz not null default now()
);
alter table private.tutor_turned_off enable row level security;
revoke all on private.tutor_turned_off from public, anon, authenticated;

create function private.tutor_accounts_of(email text)
returns table (account_id uuid, student text, account_email text, parent_email text, access text)
language sql stable security definer set search_path = ''
as $$
  select account.id, coalesce(student.name, profile.full_name), account.email,
    coalesce(permission.parent_email, student.parent_email),
    (select found.access from public.tutor_access_of(account.id) found)
  from auth.users account
  left join public.profiles profile on profile.id = account.id
  left join public.tournament_students student on student.account_id = account.id
  left join public.tutor_permissions permission on permission.account_id = account.id
  where lower(trim(tutor_accounts_of.email)) in
    (lower(account.email), lower(student.parent_email), lower(permission.parent_email));
$$;

create function private.turn_off_tutor(account uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  insert into private.tutor_turned_off (account_id) values (account) on conflict do nothing;
  delete from public.tutor_codes where account_id = account;
  delete from public.tutor_permissions where account_id = account;
  -- Their photos go with them.
  delete from public.tutor_chats where account_id = account;
end;
$$;

create function private.turn_on_tutor(account uuid)
returns void
language sql security definer set search_path = ''
as $$
  delete from private.tutor_turned_off where account_id = account;
$$;
revoke execute on function private.tutor_accounts_of(text), private.turn_off_tutor(uuid),
  private.turn_on_tutor(uuid) from public, anon, authenticated;

-- tutor_access_of gets one more answer, "off": a member whose parent had it turned off. It comes before the
-- question whether a parent said yes.
do $$
declare
  asked text := 'when not exists (
      select from public.tutor_permissions permission';
  old text;
begin
  for old in
    select pg_get_functiondef(p.oid) from pg_proc p
    where p.proname = 'tutor_access_of' and p.pronamespace = 'public'::regnamespace
  loop
    if strpos(old, asked) = 0 then raise exception 'tutor_access_of was changed'; end if;
    execute replace(old, asked,
      'when exists (select from private.tutor_turned_off off where off.account_id = account) then ''off''
    ' || asked);
  end loop;
end;
$$;
