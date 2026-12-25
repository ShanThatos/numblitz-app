-- Deletes the accounts copied by copy_old_accounts. Their scores, sign-ins and sign-in log go too.
-- To undo until January 22, 2027: put the rows back from private.old_accounts_20261225, users first.

do $$
declare
  deleted integer;
begin
  delete from auth.users
  where id in (
    select (contents ->> 'id')::uuid from private.old_accounts_20261225
    where kind = 'auth.users'
  )
  -- Never the owner's.
  and id not in (select account_id from private.account_use where keep);
  get diagnostics deleted = row_count;
  if deleted <> 10 then
    raise exception 'expected 10 accounts, not %', deleted;
  end if;
end;
$$;
