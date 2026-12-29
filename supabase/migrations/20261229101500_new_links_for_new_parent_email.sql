-- The second email to a parent has links that delete the account or close the tutor, without a code. When the
-- parent's address changed, those in the old address went on working, and the new address never got its own.
-- Now both kinds of links change with the address, and `confirm_mail` is empty again, so that the hourly jobs
-- send the second email to the new one.
-- To undo: run the older version in 20261228205500_show_parent_email.sql with "create or replace".

create or replace function public.change_parent_email(account uuid, email text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  next text := lower(btrim(change_parent_email.email));
begin
  -- Free access can hang on the old address. This account keeps it, with the address that it signs in with.
  insert into public.membership_gifts (email, free_until)
  select lower(btrim(users.email)), gift.free_until
  from public.tournament_students student
  join auth.users users on users.id = student.account_id
  join public.membership_gifts gift on gift.email = lower(student.parent_email)
  where student.account_id = account and gift.free_until > now() and users.email <> ''
  on conflict on constraint membership_gifts_pkey
    do update set free_until = greatest(membership_gifts.free_until, excluded.free_until);

  update public.tournament_students
  set parent_email = next, token = gen_random_uuid(), mail_token = gen_random_uuid(), confirm_mail = null
  where account_id = account;
  update public.tutor_permissions
  set parent_email = next, token = gen_random_uuid(), confirm_mail = null
  where account_id = account;
end;
$$;
