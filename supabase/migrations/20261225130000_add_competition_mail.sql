-- Two emails to families that signed up: a reminder up to 2 days before a competition, and a note
-- when its results are out. The Edge Function `contest` in numblitz-server writes and sends them.
--
-- They are OFF. Turning them on needs the owner's own yes, and nothing but this turns them on:
--   update private.competition_mail_switch set is_on = true, approved = '<the owner''s words, and the date>';
-- To turn them off: update private.competition_mail_switch set is_on = false;
-- While they are off, only the mail service's test addresses (@resend.dev), which reach nobody, get any.
--
-- To undo: select cron.unschedule('competition-mail') if that job exists, then
--   drop function public.claim_competition_mail(); drop table public.competition_mail,
--   private.competition_mail_switch; and the two columns of tournament_students.

alter table public.tournament_students
  -- Only in these emails, and can only stop or allow them. `token` can delete the account.
  add column mail_token uuid not null unique default gen_random_uuid(),
  add column mail_stopped_at timestamptz;

-- In `private`, so that no Edge Function can change it, not even with the service key.
create table private.competition_mail_switch (
  only_row boolean primary key default true check (only_row),
  is_on boolean not null default false,
  approved text check (approved <> ''),
  -- The mail service's free plan sends 100 emails a day. The rest is for codes.
  most_a_day smallint not null default 40,
  check (not is_on or approved is not null)
);
insert into private.competition_mail_switch default values;

-- The emails that went out, or are about to. A row is made before sending, so none goes out twice.
create table public.competition_mail (
  student_id uuid not null references public.tournament_students (id) on delete cascade,
  contest_id uuid not null references public.contests (id) on delete cascade,
  kind text not null check (kind in ('reminder', 'results')),
  claimed_at timestamptz not null default now(),
  primary key (student_id, contest_id, kind)
);
create index competition_mail_contest_id_idx on public.competition_mail (contest_id);
create index competition_mail_claimed_at_idx on public.competition_mail (claimed_at);

-- No rules, so only the service key gets in.
alter table public.competition_mail enable row level security;
revoke all on public.competition_mail from anon, authenticated;

-- Picks the next email and writes down that it goes out. No row when there is nothing to send now.
create function public.claim_competition_mail()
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
      -- Once families can pay, members who pay belong here too.
      and (not contest.members_only
        or student.free_until > contest.opens_at
        or exists (
          select from public.access_codes access
          where access.code = student.access_code and access.free_until > contest.opens_at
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
revoke all on function public.claim_competition_mail() from public, anon, authenticated;
grant execute on function public.claim_competition_mail() to service_role;
