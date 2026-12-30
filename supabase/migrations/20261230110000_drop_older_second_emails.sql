-- What only the two older second emails and their pages used. Run it after `contest` and `tutor` of
-- numblitz-server no longer use them.
--
-- To undo: the functions are in 20261228020000 and 20261229190000. Both columns only had random values:
--   alter table public.tournament_students add token uuid not null default gen_random_uuid();
--   alter table public.tutor_permissions add token uuid not null default gen_random_uuid();

drop trigger close_tutor on public.tutor_permissions;
drop function private.close_tutor(), public.unconfirmed_parents(integer), public.unconfirmed_tutor_permissions(integer),
  public.tutor_permission_with(uuid), private.tutor_permission_list();

-- `contest` sends the second emails now.
create or replace procedure private.do_tutor_chores()
language plpgsql set search_path = ''
as $$
begin
  delete from public.tutor_codes where sent_at < now() - interval '1 day';
  delete from public.tutor_photos where created_at < now() - interval '30 days';
end;
$$;

create or replace function public.change_parent_email(account uuid, email text) returns void
language plpgsql security definer set search_path = ''
as $$
declare
  next text := lower(btrim(change_parent_email.email));
begin
  -- Free access can hang on the old address. This account keeps it, with the address that it signs in with.
  insert into public.membership_gifts (email, free_until)
  select lower(btrim(users.email)), gift.free_until
  from auth.users users
  join public.membership_gifts gift on gift.email = lower(private.parent_of(account))
  where users.id = account and gift.free_until > now() and users.email <> ''
  on conflict on constraint membership_gifts_pkey
    do update set free_until = greatest(membership_gifts.free_until, excluded.free_until);

  -- With an empty `confirm_mail`, the new address gets a second email with a link of its own.
  update public.parent_permissions
  set parent_email = next, confirm_mail = null
  where account_id = account;
  update public.tournament_students
  set parent_email = next, mail_token = gen_random_uuid(),
    confirm_mail = case when exists (select from public.parent_permissions where account_id = account)
      then 'none' end
  where account_id = account;
  update public.tutor_permissions
  set parent_email = next,
    confirm_mail = case when exists (select from public.parent_permissions where account_id = account)
      then 'none' end
  where account_id = account;
end;
$$;

do $$
declare
  made text := pg_get_functiondef('private.make_test_account(text[],integer,text,integer,text,text)'::regprocedure);
  changed text := replace(replace(made,
    '(account_id, parent_email, token, terms, agreed_at, confirm_mail)',
    '(account_id, parent_email, terms, agreed_at, confirm_mail)'),
    '(account, address, gen_random_uuid(), 2, now(), ''none'')', '(account, address, 2, now(), ''none'')');
begin
  if length(made) - length(changed) <> length('token, ') + length('gen_random_uuid(), ') then
    raise exception 'make_test_account looks different';
  end if;
  execute changed;
end;
$$;

alter table public.tournament_students drop column token;
alter table public.tutor_permissions drop column token;
