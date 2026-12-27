-- Memberships bought in the iPhone app, beside those paid for on the website. Apple takes the payment.
-- The Edge Function `membership` in numblitz-server asks Apple how each purchase stands, and writes it
-- here. Nothing can be bought until the app sells it and `private.membership_switch` says so.
-- Apply this before deploying the function that reads it.
--
-- To undo: deploy the function of before, put back membership_of and delete_unused_accounts from
-- `add_memberships` and can_compete from `support_only_grades_3_to_8`, then drop the table.

create table public.apple_purchases (
  -- Apple's number of the first payment. It stays the same each month.
  id text primary key check (id ~ '^\d{1,30}$'),
  -- Only the buyer can end the payments, in their iPhone's settings, so nothing is left to do for a
  -- deleted account.
  account_id uuid not null references auth.users (id) on delete cascade,
  -- Bought by a tester or by Apple's reviewers, without real money.
  is_test boolean not null,
  status text not null check (status in ('active', 'past_due', 'ended')),
  -- As in `memberships`.
  paid_until timestamptz,
  renews_at timestamptz not null,
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index apple_purchases_account_id_idx on public.apple_purchases (account_id);

-- No rules, so only the service key gets in.
alter table public.apple_purchases enable row level security;
revoke all on public.apple_purchases from anon, authenticated;
grant select, insert, update, delete on public.apple_purchases to service_role;

-- As before, with purchases from the app.
create or replace function public.membership_of(account uuid)
returns table (
  -- When free access ends, and until when a payment counts. Null when it has ended.
  free_until timestamptz, paid_until timestamptz,
  is_on boolean, is_live boolean, is_owner boolean, prints_locked boolean
)
language sql stable security definer set search_path = ''
as $$
  select
    (select max(free.until) from (
      select code.free_until as until
      from public.memberships member
      join public.access_codes code on code.code = member.access_code
      where member.account_id = account
      union all
      select gift.free_until from public.membership_gifts gift
      where gift.email in (
        select lower(users.email) from auth.users users where users.id = account
        union all
        select lower(student.parent_email) from public.tournament_students student
        where student.account_id = account
      )
    ) free where free.until > now()),
    (select max(paid.until) from (
      select member.paid_until as until from public.memberships member
      where member.account_id = account
      union all
      select purchase.paid_until from public.apple_purchases purchase
      where purchase.account_id = account
    ) paid where paid.until > now()),
    switch.is_on or coalesce(account = any (switch.testers), false),
    switch.is_on,
    coalesce(account = any (switch.owners), false),
    switch.prints_locked
  from private.membership_switch switch;
$$;

create or replace function private.delete_unused_accounts()
returns integer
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
  ) and not exists (
    select from public.memberships member
    where member.account_id = users.id and member.paid_until > now()
  ) and not exists (
    select from public.apple_purchases purchase
    where purchase.account_id = users.id and purchase.paid_until > now()
  );
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

create or replace function private.can_compete(student public.tournament_students, contest public.contests)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (not contest.hidden or student.account_id = any (contest.testers))
    -- The same grades as `GRADES` in handler.ts.
    and student.grade between case contest.level when 'elementary' then 3 else 6 end
                          and case contest.level when 'elementary' then 5 else 8 end
    and (not contest.members_only or exists (
      select from public.membership_of(student.account_id) member
      where greatest(member.free_until, member.paid_until) > contest.opens_at
        -- A payment renews by itself, unless it was canceled.
        or exists (
          select from (
            select account_id, paid_until, ends_at from public.memberships
            union all
            select account_id, paid_until, ends_at from public.apple_purchases
          ) paid
          where paid.account_id = student.account_id and paid.paid_until > now()
            and (paid.ends_at is null or paid.ends_at > contest.opens_at)
        )
    ));
$$;
