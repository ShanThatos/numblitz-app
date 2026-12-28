-- The account page shows the parent's email that we have for the student (the owner's wish, December 28,
-- 2026). An account reads only its own, and can't change it here. Null when no parent has given one.
-- The tutor's comes first, as in private.tutor_accounts_of.
-- To undo: drop function public.my_parent_email(); the page then shows no email.

create function public.my_parent_email()
returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select parent_email from public.tutor_permissions where account_id = auth.uid()),
    (select parent_email from public.tournament_students where account_id = auth.uid())
  );
$$;
revoke all on function public.my_parent_email() from public, anon;
grant execute on function public.my_parent_email() to authenticated;

-- Changes it, for the function `tutor`, which first takes a code from the current address and one from the
-- new address (`permission.ts` in numblitz-server). By hand, when a parent lost the old address and we know
-- that it is them:
--   select public.change_parent_email('<account_id>', 'new@example.com');
--   private.tutor_accounts_of('old@example.com') finds the account.
-- To undo: drop function public.change_parent_email(uuid, text);
create function public.change_parent_email(account uuid, email text)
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

  update public.tournament_students set parent_email = next where account_id = account;
  update public.tutor_permissions set parent_email = next where account_id = account;
end;
$$;
revoke all on function public.change_parent_email(uuid, text) from public, anon, authenticated;
grant execute on function public.change_parent_email(uuid, text) to service_role;
