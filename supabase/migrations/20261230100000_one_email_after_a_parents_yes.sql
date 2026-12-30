-- One second email to parents instead of three, and one page where they decide: /parent. An older yes, to only
-- competitions or only the tutor, gets the same email, which names what they agreed to. The server side is
-- `sendConfirms` in `parent.ts` of the function `contest`. iPhone apps up to 1.3.0 still ask for the older ones.
--
-- To undo: `parents_page_of` is in 20261229190000 (drop this one first), and
--   drop function public.parents_to_confirm;

-- Yeses from a day ago or more without the second email, oldest first.
create function public.parents_to_confirm(most integer)
returns table (account_id uuid, email text, name text, is_adult boolean, agreed_to text)
language sql stable security definer set search_path = ''
as $$
  select yes.account_id, yes.parent_email,
    coalesce(student.name, nullif(btrim(profile.full_name), '')), yes.is_adult, yes.agreed_to
  from (
    select account_id, parent_email, is_adult, 'everything' as agreed_to, agreed_at
    from public.parent_permissions where confirm_mail is null
    union all
    select account_id, parent_email, false, 'competitions', agreed_at
    from public.tournament_students where confirm_mail is null
    union all
    select account_id, parent_email, false, 'tutor', agreed_at
    from public.tutor_permissions where confirm_mail is null
  ) yes
  left join public.profiles profile on profile.id = yes.account_id
  left join public.tournament_students student on student.account_id = yes.account_id
  where yes.agreed_at < now() - interval '1 day'
  order by yes.agreed_at limit most;
$$;

-- What a parent sees of each student. New: whether the tutor still needs a yes, and whether Apple is paid.
drop function public.parents_page_of(text);
create function public.parents_page_of(email text)
returns table (id uuid, name text, grade integer, topics jsonb, tests jsonb, tutor jsonb, mails boolean,
  is_adult boolean, pays_apple boolean)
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
      'is_on', not off.is_off and yes.is_given,
      -- A parent who agreed only to competitions. The student's page of the tutor asks them first.
      'needs_yes', not off.is_off and not yes.is_given,
      'has_data', exists (select from public.tutor_chats where account_id = account)
        or exists (select from public.tutor_notes where account_id = account)
    ),
    -- Null while there is no student who could compete.
    case when student.id is not null then student.mail_stopped_at is null end,
    exists (select from public.parent_permissions yes where yes.account_id = account and yes.is_adult),
    -- Only the buyer can end that, so the page says it before deleting the account.
    exists (
      select from public.apple_purchases bought
      where bought.account_id = account and bought.status = 'active' and bought.ends_at is null
    )
  from private.students_of_parent(parents_page_of.email) account
  left join public.profiles profile on profile.id = account
  left join public.tournament_students student on student.account_id = account
  cross join lateral (
    select exists (select from private.tutor_turned_off where account_id = account) as is_off
  ) off
  cross join lateral (
    select exists (select from public.parent_permissions where account_id = account)
      or exists (select from public.tutor_permissions where account_id = account and terms >= 2) as is_given
  ) yes
  order by 2, account;
$$;

revoke all on function public.parents_to_confirm(integer), public.parents_page_of(text)
  from public, anon, authenticated;
grant execute on function public.parents_to_confirm(integer), public.parents_page_of(text) to service_role;
