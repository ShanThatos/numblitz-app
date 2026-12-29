-- A parent says yes once, right after the account is made, to everything in NumBlitz: learning, tests,
-- competitions and the tutor (the owner's wish, December 29, 2026). Nobody registers for competitions any more:
-- with a membership, a parent's yes, a name and a grade, a student may just take part. A parent without an
-- account opens a page of their own with a link from an email, and decides there.
-- The server side is `parent.ts` of the function `contest`.
--
-- The older yeses stay: `tournament_students` for competitions and `tutor_permissions` for the tutor. iPhone
-- apps up to 1.4.0 still ask for them one by one, and they go on counting for what they were given for.
--
-- To undo: run the older versions of the changed functions again (in 20261225191000, 20261226010000,
-- 20261228002508, 20261228050000, 20261228205500, 20261229101500 and 20261229103000, and in
-- 20261225181046 for `take_device_scores`), then
--   select cron.unschedule('forget-unanswered-parents');
--   drop trigger wait_for_parent on public.scores;
--   drop trigger close_tutor on public.tutor_permissions;
--   drop function private.wait_for_parent, private.close_tutor, private.forget_unanswered_parents, private.students_of_parent,
--     private.has_agreed, public.parents_yes_of, public.try_parent_request, public.agree_to_all,
--     public.parents_page_of, public.unconfirmed_parents, public.set_tutor, public.parent_email_of, private.parent_of;
--   drop table public.parent_links, public.parent_requests, private.parent_waiting;
-- Keep `parent_permissions`: it is the proof that parents agreed.

-- The yes.
create table public.parent_permissions (
  account_id uuid primary key references auth.users on delete cascade,
  parent_email text not null check (char_length(parent_email) <= 200),
  -- What the parent agreed to. Raise it when we save or share more, and ask again then.
  terms integer not null default 1,
  -- Someone who said to be 18 or older and to use the account alone. Nothing else about the account differs:
  -- a site made for children has to treat everyone as a child (FTC's COPPA FAQ, D.4).
  is_adult boolean not null default false,
  agreed_at timestamptz not null default now(),
  -- The id of the second email, a day later, which has the link to the parent's page.
  confirm_mail text
);
create index on public.parent_permissions (lower(parent_email));

-- An email that asks a parent. The code is for the page where the student is, the token for the link.
create table public.parent_requests (
  id uuid primary key,
  account_id uuid not null references auth.users on delete cascade,
  email text not null check (char_length(email) <= 200),
  hash text not null,
  token uuid not null unique default gen_random_uuid(),
  is_adult boolean not null default false,
  tries integer not null default 0,
  sent_at timestamptz not null default now()
);
create index on public.parent_requests (account_id);
create index on public.parent_requests (email);

-- The links to the parent's page. Each works for 48 hours. After that it can only email a new one.
create table public.parent_links (
  token uuid primary key,
  email text not null check (char_length(email) <= 200),
  made_at timestamptz not null default now()
);
create index on public.parent_links (email);

-- New accounts whose parent hasn't answered. They save nothing, and are deleted after a week.
create table private.parent_waiting (
  account_id uuid primary key references auth.users on delete cascade,
  since timestamptz not null default now()
);

alter table public.parent_permissions enable row level security;
alter table public.parent_requests enable row level security;
alter table public.parent_links enable row level security;
alter table private.parent_waiting enable row level security;
revoke all on public.parent_permissions, public.parent_requests, public.parent_links from anon, authenticated;
grant all on public.parent_permissions, public.parent_requests, public.parent_links to service_role;

-- The parent's address, whichever yes it came with.
create function private.parent_of(account uuid) returns text
language sql stable security definer set search_path = ''
as $$
  select coalesce(
    (select parent_email from public.parent_permissions where account_id = account),
    (select parent_email from public.tutor_permissions where account_id = account),
    (select parent_email from public.tournament_students where account_id = account)
  );
$$;

create function public.parent_email_of(account uuid) returns text
language sql stable security definer set search_path = ''
as $$ select private.parent_of(account) $$;

create or replace function public.my_parent_email() returns text
language sql stable security definer set search_path = ''
as $$ select private.parent_of(auth.uid()) $$;

-- Whoever gave both older yeses has agreed to everything there is, so nobody asks them again.
create function private.has_agreed(account uuid) returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (select from public.parent_permissions where account_id = account)
    or (
      exists (select from public.tournament_students where account_id = account and agreed_at is not null)
      and exists (select from public.tutor_permissions where account_id = account and terms >= 2)
    );
$$;

-- Where an account stands. `marks` is for the page that asks for the yes: a brand-new account that opens it
-- waits from then on. Older iPhone apps never open it, so their accounts go on as before.
create function public.parents_yes_of(account uuid, marks boolean default false)
returns table (agreed boolean, parent_email text, account_email text, is_new boolean, waits boolean,
  request uuid, asked text, is_adult boolean)
language plpgsql security definer set search_path = ''
as $$
#variable_conflict use_column
declare
  made timestamptz := (select created_at from auth.users where id = account);
begin
  if marks and made > now() - interval '1 day' and private.parent_of(account) is null
    and not exists (select from public.scores where user_id = account)
  then
    insert into private.parent_waiting (account_id) values (account) on conflict do nothing;
  end if;
  return query
    select private.has_agreed(account), private.parent_of(account),
      (select lower(users.email) from auth.users users where users.id = account),
      coalesce(made > now() - interval '1 day', false),
      exists (select from private.parent_waiting waiting where waiting.account_id = account),
      latest.id, latest.email,
      coalesce(
        (select yes.is_adult from public.parent_permissions yes where yes.account_id = account),
        latest.is_adult, false
      )
    from (select 1) one
    left join lateral (
      select asking.id, asking.email, asking.is_adult from public.parent_requests asking
      where asking.account_id = account and asking.sent_at > now() - interval '7 days'
      order by asking.sent_at desc limit 1
    ) latest on true;
end;
$$;

-- Counts one more try of a code. No row if it is another account's, too old or tried too often.
create function public.try_parent_request(account uuid, request uuid)
returns table (hash text, email text)
language sql security definer set search_path = ''
as $$
  update public.parent_requests asking set tries = asking.tries + 1
  where asking.id = request and asking.account_id = account and asking.tries < 5
    and asking.sent_at > now() - interval '7 days'
  returning asking.hash, asking.email;
$$;

-- Saves the yes that a request got. False if the request is gone.
create function public.agree_to_all(request uuid) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  asking public.parent_requests;
begin
  select * into asking from public.parent_requests
  where id = request and sent_at > now() - interval '7 days';
  if not found then return false; end if;
  insert into public.parent_permissions (account_id, parent_email, is_adult)
  values (asking.account_id, lower(asking.email), asking.is_adult)
  on conflict (account_id) do nothing;
  delete from private.parent_waiting where account_id = asking.account_id;
  -- The new second email says all that the older ones would.
  update public.tournament_students set confirm_mail = 'none'
  where account_id = asking.account_id and confirm_mail is null;
  update public.tutor_permissions set confirm_mail = 'none'
  where account_id = asking.account_id and confirm_mail is null;
  -- Someone who typed the name and grade earlier doesn't have to again.
  insert into public.tournament_students (account_id, name, grade, parent_email, agreed_at, confirm_mail)
  select id, btrim(full_name), grade, lower(asking.email), now(), 'none'
  from public.profiles
  where id = asking.account_id and grade between 3 and 8 and char_length(btrim(full_name)) between 2 and 40
  on conflict (account_id) do nothing;
  delete from public.parent_requests where account_id = asking.account_id;
  return true;
end;
$$;

-- The record of a student, which tests belong to, exists as soon as there is a yes and a name.
create or replace function public.save_student(account uuid, name text, grade integer) returns void
language sql set search_path = ''
as $$
  update public.profiles
  set full_name = save_student.name, grade = save_student.grade
  where id = account;
  update public.tournament_students
  set name = save_student.name, grade = save_student.grade
  where account_id = account;
  insert into public.tournament_students (account_id, name, grade, parent_email, agreed_at, confirm_mail)
  select account_id, save_student.name, save_student.grade, parent_email, agreed_at, 'none'
  from public.parent_permissions where account_id = account
  on conflict (account_id) do nothing;
$$;

-- Before the yes, nothing that a child does is saved.
create function private.wait_for_parent() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from private.parent_waiting where account_id = new.user_id) then
    raise exception 'A parent has to agree first' using errcode = 'PT403';
  end if;
  return new;
end;
$$;
create trigger wait_for_parent before insert on public.scores
  for each row execute function private.wait_for_parent();

-- Scores from before the yes stay on the device, and a new account takes them once a parent agreed.
create or replace function public.take_device_scores(best jsonb) returns boolean
language plpgsql security definer set search_path = ''
as $$
declare
  account uuid := (select auth.uid());
begin
  if account is null or jsonb_typeof(best) is distinct from 'object'
    or exists (select from private.parent_waiting where account_id = account)
    or not exists (
      select from auth.users
      where id = account and (
        -- New means: this is the first time anyone signed in to it,
        last_sign_in_at < created_at + interval '5 minutes'
        -- or nobody could save anything in it until now.
        or (
          exists (
            select from public.parent_permissions
            where account_id = account and agreed_at < created_at + interval '8 days'
              and agreed_at > now() - interval '8 days'
          )
          and not exists (select from public.scores where user_id = account and type <> 'device_quiz')
        )
      )
    )
  then
    return false;
  end if;
  -- Only the score is known, not the problems, so these are not in the list of quizzes.
  insert into public.scores (user_id, model_id, type, result)
  select account, trick.id, 'device_quiz', json_build_object('score', one.score::numeric)
  from jsonb_each_text(best) one (trick_id, score)
  join public.mathgen_models trick on trick.id::text = one.trick_id
  where one.score ~ '^(100|\d{1,2}(\.\d{1,20})?)$'
    -- The device asks again if the answer got lost.
    and not exists (
      select from public.scores
      where user_id = account and model_id = trick.id and type = 'device_quiz'
    );
  return true;
end;
$$;

-- All accounts whose parent has this address.
create function private.students_of_parent(email text) returns setof uuid
language sql stable security definer set search_path = ''
as $$
  select account.id from (
    select account_id as id from public.parent_permissions where lower(parent_email) = lower(email)
    union select account_id from public.tutor_permissions where lower(parent_email) = lower(email)
    union select account_id from public.tournament_students where lower(parent_email) = lower(email)
  ) account
  -- The newest yes decides, if their addresses differ.
  where lower(private.parent_of(account.id)) = lower(students_of_parent.email);
$$;

-- What a parent sees of each student.
create function public.parents_page_of(email text)
returns table (id uuid, name text, grade integer, topics jsonb, tests jsonb, tutor jsonb, mails boolean,
  is_adult boolean)
language sql stable security definer set search_path = ''
as $$
  select account, coalesce(student.name, nullif(btrim(profile.full_name), ''), 'Student'),
    coalesce(student.grade, profile.grade)::integer,
    (
      select jsonb_build_object('all', count(*), 'done', count(*) filter (where exists (
        select from public.scores score
        where score.user_id = account and score.model_id = trick.id
          and score.type in ('practice_quiz', 'device_quiz') and (score.result ->> 'score')::numeric >= 80
      )))
      from public.mathgen_models trick
      join public.trick_pages page on page.model_id = trick.id
      where not trick.hidden and (
        coalesce(student.grade, profile.grade, 6) > 5 or page.in_elementary
        or exists (
          select from public.trick_versions version
          where version.trick = trick.name and version.elementary is not null
        )
      )
    ),
    (
      select coalesce(jsonb_agg(jsonb_build_object(
        'title', test.title, 'taken_at', test.started_at, 'score', test.score
      ) order by test.started_at desc), '[]')
      from (
        select entry.started_at, entry.score, coalesce(contest.title,
          case entry.subject when 'math' then 'General Math' else 'Number Sense' end || ' Practice Test') as title
        from public.tournament_entries entry
        left join public.contests contest on contest.id = entry.contest_id
        where entry.student_id = student.id and entry.finished_at is not null
          -- As for the student: nothing before the results are out, and nothing that was only opened.
          and (contest.id is null or contest.results_at <= now())
          and exists (select from jsonb_array_elements_text(entry.answers) answer where answer <> '')
        order by entry.started_at desc limit 3
      ) test
    ),
    jsonb_build_object(
      'is_on', not exists (select from private.tutor_turned_off where account_id = account)
        and (
          exists (select from public.parent_permissions where account_id = account)
          or exists (select from public.tutor_permissions where account_id = account and terms >= 2)
        ),
      'has_data', exists (select from public.tutor_chats where account_id = account)
        or exists (select from public.tutor_notes where account_id = account)
    ),
    -- Null while there is no student who could compete.
    case when student.id is not null then student.mail_stopped_at is null end,
    exists (select from public.parent_permissions yes where yes.account_id = account and yes.is_adult)
  from private.students_of_parent(parents_page_of.email) account
  left join public.profiles profile on profile.id = account
  left join public.tournament_students student on student.account_id = account
  order by 2, account;
$$;

-- Yeses from a day ago or more without the second email, oldest first.
create function public.unconfirmed_parents(most integer)
returns table (account_id uuid, email text, name text, is_adult boolean)
language sql stable security definer set search_path = ''
as $$
  select yes.account_id, yes.parent_email, nullif(btrim(profile.full_name), ''), yes.is_adult
  from public.parent_permissions yes
  left join public.profiles profile on profile.id = yes.account_id
  where yes.confirm_mail is null and yes.agreed_at < now() - interval '1 day'
  order by yes.agreed_at limit most;
$$;

-- A parent's switch. Off deletes nothing: deleting the chats is a choice of its own.
create function public.set_tutor(account uuid, is_on boolean) returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if is_on then
    delete from private.tutor_turned_off where account_id = account;
  else
    insert into private.tutor_turned_off (account_id) values (account) on conflict do nothing;
  end if;
end;
$$;

-- The link in the older second email about the tutor takes that yes back. With the new yes the tutor would
-- stay open, so it is turned off then.
create function private.close_tutor() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  if exists (select from public.parent_permissions where account_id = old.account_id)
    and exists (select from auth.users where id = old.account_id)
  then
    insert into private.tutor_turned_off (account_id) values (old.account_id) on conflict do nothing;
  end if;
  return null;
end;
$$;
create trigger close_tutor after delete on public.tutor_permissions
  for each row execute function private.close_tutor();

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

  -- With an empty `confirm_mail`, the new address gets a second email with links of its own.
  update public.parent_permissions
  set parent_email = next, confirm_mail = null
  where account_id = account;
  update public.tournament_students
  set parent_email = next, token = gen_random_uuid(), mail_token = gen_random_uuid(),
    confirm_mail = case when exists (select from public.parent_permissions where account_id = account)
      then 'none' end
  where account_id = account;
  update public.tutor_permissions
  set parent_email = next, token = gen_random_uuid(),
    confirm_mail = case when exists (select from public.parent_permissions where account_id = account)
      then 'none' end
  where account_id = account;
end;
$$;

create or replace function public.membership_of(account uuid)
returns TABLE(free_until timestamp with time zone, paid_until timestamp with time zone, is_on boolean, is_live boolean, is_owner boolean, prints_locked boolean)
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
        select lower(private.parent_of(account))
      )
    ) free where free.until > now()),
    (select max(paid.until) from (
      select member.paid_until as until from public.memberships member
      where member.account_id = account
      union all
      select purchase.paid_until from public.apple_purchases purchase
      where purchase.account_id = account
    ) paid where paid.until > now()),
    case when switch.is_on
      then not exists (select from private.test_accounts test where test.account_id = account)
      else coalesce(account = any (switch.testers), false)
    end,
    switch.is_on,
    coalesce(account = any (switch.owners), false),
    switch.prints_locked
  from private.membership_switch switch;
$$
;

create or replace function public.tutor_access_of(account uuid, counts_payment boolean DEFAULT true)
returns TABLE(access text, parent_email text, name text, teacher text, instructions text)
language sql stable security definer set search_path = ''
as $$
  select found.access, private.parent_of(account),
    nullif(split_part(trim(coalesce(student.name, (select p.full_name from public.profiles p where p.id = account))), ' ', 1), ''),
    case when found.access = 'open' then setup.teacher end,
    case when found.access = 'open' then setup.instructions end
  from private.tutor_setup setup
  left join public.tournament_students student on student.account_id = account
  cross join lateral (select case
    when not exists (
      select from public.membership_of(account) member
      where member.free_until is not null or (counts_payment and member.paid_until is not null)
    ) then 'member'
    when exists (select from private.tutor_turned_off off where off.account_id = account) then 'off'
    when not exists (
      select from public.tutor_permissions permission
      where permission.account_id = account and permission.terms >= 2
    ) and not exists (
      select from public.parent_permissions yes where yes.account_id = account
    ) then 'permission'
    else 'open'
  end as access) found;
$$
;

create or replace function private.tutor_accounts_of(email text)
returns TABLE(account_id uuid, student text, account_email text, parent_email text, access text)
language sql stable security definer set search_path = ''
as $$
  select account.id, coalesce(student.name, profile.full_name), account.email,
    private.parent_of(account.id),
    (select found.access from public.tutor_access_of(account.id) found)
  from auth.users account
  left join public.profiles profile on profile.id = account.id
  left join public.tournament_students student on student.account_id = account.id
  left join public.tutor_permissions permission on permission.account_id = account.id
  where lower(trim(tutor_accounts_of.email)) in
    (lower(account.email), lower(student.parent_email), lower(permission.parent_email),
     lower(private.parent_of(account.id)));
$$
;

create or replace function public.claim_competition_mail()
returns TABLE(student_id uuid, contest_id uuid, kind text, name text, parent_email text, mail_token uuid, opens_at timestamp with time zone, tests jsonb)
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

  select student.id as student, contest.id as contest, contest.opens_at as opens, due.kind
  into picked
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
      and private.can_compete(student, contest)
      -- Nobody registers, so not everyone who may take part gets one: only new students, and those who
      -- took part lately. The mail service allows few emails a day.
      and (student.agreed_at > now() - interval '14 days'
        or exists (
          select from public.memberships member
          where member.account_id = student.account_id and member.agreed_at > now() - interval '14 days'
        )
        or exists (
          select from public.tournament_entries entry
          where entry.student_id = student.id and entry.contest_id is not null
            and entry.started_at > now() - interval '28 days'
        ))
  ) due
  where student.agreed_at is not null
    and student.mail_stopped_at is null
    and (switch.is_on or student.parent_email like '%@resend.dev')
    and not exists (
      select from public.competition_mail mail
      join public.contests mailed on mailed.id = mail.contest_id
      where mail.student_id = student.id and mail.kind = due.kind
        and mailed.opens_at = contest.opens_at
    )
  order by due.kind desc, student.agreed_at, student.id
  limit 1;
  if not found then return; end if;

  insert into public.competition_mail (student_id, contest_id, kind)
  values (picked.student, picked.contest, picked.kind);
  return query
    select student.id, picked.contest, picked.kind, student.name, student.parent_email,
      student.mail_token, picked.opens, (
        select jsonb_agg(
          jsonb_build_object(
            'subject', contest.event, 'closes_at', contest.closes_at, 'minutes', contest.minutes
          )
          order by contest.event desc
        )
        from public.contests contest
        where contest.opens_at = picked.opens and private.can_compete(student, contest)
      )
    from public.tournament_students student
    where student.id = picked.student;
end;
$$
;

create or replace function private.make_test_account(kinds text[] DEFAULT '{new}'::text[], grade integer DEFAULT 7, page text DEFAULT '/'::text, hours integer DEFAULT 6, label text DEFAULT ('agent-'::text || encode(extensions.gen_random_bytes(6), 'hex'::text)), site text DEFAULT 'https://numblitz.app'::text)
returns TABLE(link text, email text, account_id uuid, ends_at timestamp with time zone)
language plpgsql set search_path = ''
as $$
#variable_conflict use_column
declare
  account constant uuid := gen_random_uuid();
  -- A test address of our mail service. Its mail reaches nobody.
  address constant text := 'delivered+' || label || '@resend.dev';
  stops constant timestamptz := now() + make_interval(hours => hours);
  is_member constant boolean := kinds && '{member,history,mid_test,tutor}';
  is_signed_up constant boolean := kinds && '{signed_up,member,free,ended,history,mid_test,competition,tutor}';
  student uuid;
begin
  if not kinds <@ '{new,student,signed_up,member,free,ended,history,mid_test,competition,tutor}' then
    raise exception 'There is no such kind of account: %', kinds;
  end if;
  if 'new' = any (kinds) and is_signed_up then
    raise exception 'A new account has no student yet, so it goes with nothing else';
  end if;
  if num_nulls(kinds, grade, page, hours, label, site) > 0 then raise exception 'Nothing may be null'; end if;
  if 'competition' = any (kinds)
    and (select count(*) from private.test_accounts test where 'competition' = any (test.kinds)) >= 5 then
    raise exception 'There are already 5 accounts with competitions of their own. Delete them first';
  end if;
  if grade not between 3 and 8 then raise exception 'NumBlitz is for grades 3 to 8'; end if;
  if hours not between 2 and 24 then raise exception 'An account lasts 2 to 24 hours'; end if;
  if label !~ '^[a-z0-9-]{1,40}$' then raise exception 'A label has only a-z, 0-9 and -'; end if;

  -- First of all, so that the rules below already know it.
  insert into private.test_accounts (account_id, email, kinds, ends_at)
  values (account, address, make_test_account.kinds, stops);
  -- Like one that Supabase makes for a new address. An address that has an account is refused.
  insert into auth.users (
    instance_id, id, aud, role, email, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at, confirmation_token, recovery_token, email_change, email_change_token_new
  ) values (
    '00000000-0000-0000-0000-000000000000', account, 'authenticated', 'authenticated', address, now(),
    '{"provider": "email", "providers": ["email"]}', '{"email_verified": true}',
    case when 'history' = any (kinds) then now() - interval '90 days' else now() end, now(), '', '', '', ''
  );
  insert into auth.identities (
    id, user_id, provider, provider_id, identity_data, last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(), account, 'email', account::text,
    jsonb_build_object('sub', account, 'email', address, 'email_verified', false, 'phone_verified', false),
    now(), now(), now()
  );

  if is_signed_up then
    insert into public.tournament_students (account_id, name, grade, parent_email, agreed_at)
    values (account, 'Test Student', make_test_account.grade, address, now())
    returning id into student;
    insert into public.parent_permissions (account_id, parent_email, agreed_at, confirm_mail)
    values (account, address, now(), 'none');
  end if;
  if is_signed_up or 'student' = any (kinds) then
    perform public.save_student(account, 'Test Student', make_test_account.grade);
  end if;

  if is_member and not kinds && '{free,ended}' then
    insert into public.memberships (account_id, agreed_at, status, paid_until, renews_at)
    values (account, now(), 'active', now() + interval '33 days', now() + interval '30 days');
  elsif 'ended' = any (kinds) then
    insert into public.memberships (account_id, agreed_at, status, paid_until, renews_at, ends_at)
    values (account, now() - interval '37 days', 'canceled', now() - interval '7 days',
      now() - interval '7 days', now() - interval '7 days');
  end if;
  if 'free' = any (kinds) then
    insert into public.membership_gifts (email, free_until) values (address, stops);
  end if;

  if 'history' = any (kinds) then perform private.add_test_history(account, student, make_test_account.grade); end if;
  if 'mid_test' = any (kinds) then
    insert into public.tournament_entries (student_id, subject, grade, questions, answers, seconds, started_at)
    select student, 'number_sense', make_test_account.grade, jsonb_agg(question order by n),
      jsonb_agg(question -> 'answer' order by n) filter (where n <= 12),
      jsonb_agg(case when n <= 12 then 5 else 0 end order by n), now() - interval '1 minute'
    from private.test_questions(80, 0);
  end if;
  if 'competition' = any (kinds) then
    -- With questions, or the function `contest` would make them for the next family that opens the list.
    -- Several at once are too much work for it, and that family would get an error.
    insert into public.contests
      (title, event, level, minutes, opens_at, closes_at, results_at, hidden, testers, members_only, questions)
    select 'Test competition', event, case when grade <= 5 then 'elementary' else 'middle' end, minutes, now(),
      now() + (stops - now()) / 2, now() + (stops - now()) / 2 + make_interval(mins => minutes, secs => 10),
      true, array[account], false,
      (select jsonb_agg(question order by n) from private.test_questions(amount, 9, event = 'math'))
    from (values ('number_sense', 10, 80), ('math', 40, 50)) test (event, minutes, amount);
  end if;
  if 'tutor' = any (kinds) then
    -- With a second email already sent, because this one's mail reaches nobody.
    insert into public.tutor_permissions (account_id, parent_email, token, terms, agreed_at, confirm_mail)
    values (account, address, gen_random_uuid(), 2, now(), 'none');
  end if;

  return query select private.test_account_link(address, page, site), address, account, stops;
end;
$$
;

-- Deletes what waits for an answer that never came, as our email to the parent says. The hour before the
-- week is over leaves time for the job, so that it is never later than that.
create function private.forget_unanswered_parents() returns integer
language plpgsql set search_path = ''
as $$
declare
  deleted integer;
begin
  delete from auth.users
  where id in (select account_id from private.parent_waiting where since < now() - interval '6 days 23 hours')
    -- The week starts again with each email to a parent.
    and not exists (
      select from public.parent_requests asking
      where asking.account_id = users.id and asking.sent_at > now() - interval '6 days 23 hours'
    )
    -- Never what someone paid for or was given.
    and not exists (
      select from public.membership_of(users.id) member
      where member.free_until is not null or member.paid_until is not null
    );
  get diagnostics deleted = row_count;
  delete from public.parent_requests where sent_at < now() - interval '6 days 23 hours';
  delete from public.parent_links link
  where link.made_at < now() - interval '30 days'
    or not exists (select from private.students_of_parent(link.email));
  return deleted;
end;
$$;
select cron.schedule('forget-unanswered-parents', '52 * * * *', 'select private.forget_unanswered_parents()');

revoke all on function
  private.parent_of(uuid), private.has_agreed(uuid), private.wait_for_parent(), private.students_of_parent(text),
  private.close_tutor(), private.forget_unanswered_parents(),
  public.parent_email_of(uuid), public.parents_yes_of(uuid, boolean), public.try_parent_request(uuid, uuid),
  public.agree_to_all(uuid), public.parents_page_of(text), public.unconfirmed_parents(integer),
  public.set_tutor(uuid, boolean)
from public, anon, authenticated;
grant execute on function
  public.parent_email_of(uuid), public.parents_yes_of(uuid, boolean), public.try_parent_request(uuid, uuid),
  public.agree_to_all(uuid), public.parents_page_of(text), public.unconfirmed_parents(integer),
  public.set_tutor(uuid, boolean)
to service_role;
