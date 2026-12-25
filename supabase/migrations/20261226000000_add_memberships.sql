-- The membership: $10 a month through Stripe, or free until a date. One row for each account that has,
-- had or tried to get one, so it works without a student too, such as for a teacher.
-- The Edge Functions `membership` and `contest` in numblitz-server read and write it.
--
-- Paying is OFF. While it is off, only `testers` see anything about it, and only with a test key of
-- Stripe, which takes no real money. Turning it on needs the owner's own yes:
--   update private.membership_switch set is_on = true, approved = '<the owner''s words, and the date>';
-- Two more switches decide what only members get. Leave them until paying is on:
--   printable tests: update private.membership_switch set prints_locked = true;
--   competitions: `members_only` in `contests`, and in the function private.add_competitions.
--
-- Free access moves here from `tournament_students`. Its four old columns (free_until, access_code,
-- code_tries, tried_at) stay until the new function `contest` is deployed, and can be dropped then.
--
-- To undo: unschedule the job `membership-chores`, put back the function claim_competition_mail from
-- `add_competition_mail` and delete_unused_accounts from `delete_unused_accounts`, deploy the old
-- `contest`, then drop the functions, the trigger, the column `contact.company` and the three tables
-- made here.

create table public.memberships (
  id uuid primary key default gen_random_uuid(),
  -- Null once the account is deleted. The hourly job then ends the payments and deletes the row.
  account_id uuid unique references auth.users (id) on delete set null,

  access_code text references public.access_codes (code),
  -- Wrong codes since `tried_at`, so that nobody can guess one.
  code_tries smallint not null default 0,
  tried_at timestamptz,

  -- When someone who is 18 or older last agreed to pay every month, and to which version of the terms.
  agreed_at timestamptz,
  agreed_terms text,

  -- The rest comes from Stripe. We never see a card number.
  customer text unique,
  -- The payment page that was opened last, until it is paid or ends.
  checkout text,
  subscription text,
  status text,
  -- Until when what was paid counts, with a few days to spare for a renewal.
  paid_until timestamptz,
  renews_at timestamptz,
  -- Set once the parent has canceled.
  ends_at timestamptz,
  created_at timestamptz not null default now()
);
create index memberships_access_code_idx on public.memberships (access_code);

-- Free access for one person, by email: the account's, or the parent's from the sign-up. It also
-- works for someone who has no account yet.
create table public.membership_gifts (
  email text primary key check (email = lower(btrim(email)) and char_length(email) <= 200),
  free_until timestamptz not null,
  created_at timestamptz not null default now()
);

-- In `private`, so that no Edge Function can change the switches, not even with the service key.
create table private.membership_switch (
  only_row boolean primary key default true check (only_row),
  is_on boolean not null default false,
  approved text check (approved <> ''),
  prints_locked boolean not null default false,
  -- Accounts that see the membership while it is off.
  testers uuid[] not null default '{}',
  -- Accounts that can give free access.
  owners uuid[] not null default '{}',
  check (not is_on or approved is not null)
);
insert into private.membership_switch default values;

-- What the function `membership` made at Stripe, for the key it was made with.
create table public.stripe_setup (
  only_row boolean primary key default true check (only_row),
  key_hash text not null,
  -- By plan: {"month": "price_..."}
  prices jsonb not null,
  portal text not null
);

insert into public.memberships (account_id, access_code, code_tries, tried_at)
select account_id, access_code, code_tries, tried_at
from public.tournament_students where access_code is not null or code_tries > 0;

insert into public.membership_gifts (email, free_until)
select lower(btrim(coalesce(users.email, student.parent_email))), max(student.free_until)
from public.tournament_students student
join auth.users users on users.id = student.account_id
where student.free_until is not null
group by 1;

-- The company that runs NumBlitz, for the terms and the privacy policy. Without one, `name` does. Its
-- name and address on receipts are typed in at Stripe.
alter table public.contact add column company text check (company <> '');

-- No rules, so only the service key gets in.
alter table public.memberships enable row level security;
alter table public.membership_gifts enable row level security;
alter table public.stripe_setup enable row level security;
revoke all on public.memberships, public.membership_gifts, public.stripe_setup
  from anon, authenticated;

-- What an account may do. Always one row.
create function public.membership_of(account uuid)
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
    (select member.paid_until from public.memberships member
      where member.account_id = account and member.paid_until > now()),
    switch.is_on or coalesce(account = any (switch.testers), false),
    switch.is_on,
    coalesce(account = any (switch.owners), false),
    switch.prints_locked
  from private.membership_switch switch;
$$;

-- Uses an access code: 'used', 'wrong', 'ended', 'full' or 'wait' after too many wrong ones.
create function public.use_access_code(account uuid, given text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  member public.memberships;
  code public.access_codes;
begin
  insert into public.memberships (account_id) values (account) on conflict do nothing;
  select * into strict member from public.memberships where account_id = account for update;
  if member.tried_at is null or member.tried_at <= now() - interval '1 day' then
    member.code_tries := 0;
  end if;
  if member.code_tries >= 10 then return 'wait'; end if;

  -- Locked, so that two students can't both take the last place.
  select * into code from public.access_codes where access_codes.code = given and not off for update;
  if not found then
    update public.memberships
    set code_tries = member.code_tries + 1,
      tried_at = case when member.code_tries = 0 then now() else tried_at end
    where id = member.id;
    return 'wrong';
  end if;
  if code.free_until <= now() then return 'ended'; end if;
  if member.access_code is distinct from code.code then
    if (select count(*) from public.memberships where access_code = code.code) >= code.places then
      return 'full';
    end if;
    update public.memberships set access_code = code.code where id = member.id;
  end if;
  return 'used';
end;
$$;

revoke execute on function public.membership_of(uuid), public.use_access_code(uuid, text)
  from public, anon, authenticated;
grant execute on function public.membership_of(uuid), public.use_access_code(uuid, text)
  to service_role;

-- A deleted account takes its free access by email along.
create function private.forget_gift() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from public.membership_gifts where email = lower(old.email);
  return old;
end;
$$;
create trigger forget_gift before delete on auth.users
  for each row execute function private.forget_gift();

-- As before, but never an account that pays.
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
  );
  get diagnostics deleted = row_count;
  return deleted;
end;
$$;

-- As before, but members who pay get the reminders of competitions for members too.
create or replace function public.claim_competition_mail()
returns table (
  student_id uuid, contest_id uuid, kind text, name text, parent_email text, mail_token uuid,
  opens_at timestamptz, closes_at timestamptz, minutes smallint
)
language plpgsql security definer set search_path = ''
as $$
declare
  switch private.competition_mail_switch;
  picked record;
begin
  -- One at a time, or two calls at once could go over the limit.
  perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtext('competition_mail'));
  select * into strict switch from private.competition_mail_switch;
  if (select count(*) from public.competition_mail mail
      where mail.claimed_at >= date_trunc('day', now(), 'UTC')) >= switch.most_a_day then
    return;
  end if;

  select student.id as student, contest.id as contest, due.kind into picked
  from public.tournament_students student
  join public.contests contest
    on not contest.hidden or student.account_id = any (contest.testers)
  cross join lateral (
    select 'results' as kind
    where now() >= contest.results_at and now() < contest.results_at + interval '2 days'
      and exists (
        select from public.tournament_entries entry
        where entry.student_id = student.id and entry.contest_id = contest.id
      )
    union all
    select 'reminder'
    where now() >= contest.opens_at - interval '2 days'
      -- Not on the day itself (in UTC, like the mail service's limit): then families need codes.
      and now() < date_trunc('day', contest.opens_at, 'UTC')
      -- The same grades as `GRADES` in handler.ts.
      and student.grade between case contest.level when 'elementary' then 1 else 6 end
                            and case contest.level when 'elementary' then 5 else 8 end
      and (not contest.members_only or exists (
        select from public.membership_of(student.account_id) member
        where greatest(member.free_until, member.paid_until) > contest.opens_at
          -- A payment renews by itself, unless it was canceled.
          or member.paid_until is not null and not exists (
            select from public.memberships paid
            where paid.account_id = student.account_id and paid.ends_at <= contest.opens_at
          )
      ))
  ) due
  where student.agreed_at is not null
    and student.mail_stopped_at is null
    and (switch.is_on or student.parent_email like '%@resend.dev')
    and not exists (
      select from public.competition_mail mail
      where mail.student_id = student.id and mail.contest_id = contest.id and mail.kind = due.kind
    )
  order by due.kind desc, student.agreed_at, student.id
  limit 1;
  if not found then return; end if;

  insert into public.competition_mail (student_id, contest_id, kind)
  values (picked.student, picked.contest, picked.kind);
  return query
    select student.id, contest.id, picked.kind, student.name, student.parent_email,
      student.mail_token, contest.opens_at, contest.closes_at, contest.minutes
    from public.tournament_students student, public.contests contest
    where student.id = picked.student and contest.id = picked.contest;
end;
$$;

-- Ends the payments of deleted accounts, and asks Stripe about renewals that we heard nothing of.
select cron.schedule('membership-chores', '22 * * * *', $$
  select extensions.http_set_curlopt('CURLOPT_TIMEOUT_MS', '60000');
  select status from extensions.http_post('https://uhfwvrttwkpkezltxzpv.supabase.co/functions/v1/membership/chores', '{}', 'application/json');
$$);
