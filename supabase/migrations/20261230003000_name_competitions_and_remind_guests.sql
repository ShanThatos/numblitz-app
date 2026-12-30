-- Two small corrections after a rehearsal of the first competition for members.
--
-- 1. The parent page called every competition "Weekly Competition", so number sense and general math of one
--    week looked the same. It now names the subject.
-- 2. A reminder goes only to new members and those who took part lately. Whoever got the membership with a code
--    or as a gift is new too, also when a parent said yes long before. The owner invites guests this way.
--
-- To undo: run both functions of 20261229190000 again.

create or replace function public.parents_page_of(email text)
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
        select entry.started_at, entry.score,
          case entry.subject when 'math' then 'General Math' else 'Number Sense' end
            || case when contest.id is null then ' Practice Test' else ' Competition' end as title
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
          where member.account_id = student.account_id
            and (member.agreed_at > now() - interval '14 days'
              or (member.access_code is not null and member.created_at > now() - interval '14 days'))
        )
        or exists (
          select from public.membership_gifts gift
          where gift.email in (
              (select lower(users.email) from auth.users users where users.id = student.account_id),
              lower(private.parent_of(student.account_id))
            )
            and gift.created_at > now() - interval '14 days'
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
$$;
