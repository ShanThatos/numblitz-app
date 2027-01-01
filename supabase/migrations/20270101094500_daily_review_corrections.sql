-- Corrections found by the daily review of January 1, 2027.

-- 1. What app versions 1.0 and 1.1 show as the explanation of a topic is now made from its lesson whenever they
-- ask. Before, each migration that changed a lesson had to copy it into mathgen_models.explanation, and most
-- didn't. That column is now read only for the 7 lessons with a chart, such as the table of squares: the app
-- draws those itself, while the older texts have them written out. A new topic doesn't need it.
-- To undo: make the view as in 20261228040023, then drop function private.old_explanation, private.old_lines
-- and private.old_line.
-- The functions come from those migrations, and now show tables and % too. They read no table themselves, and
-- whoever reads the view must be able to run them.
create function private.old_line(line text, more jsonb default '{}') returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('insert', case when i % 2 = 1 then to_jsonb(x) else
    jsonb_build_object('formula', replace(replace(replace(replace(replace(regexp_replace(x, '(?<!\\)%', '\\%', 'g'), '×', '\times '), '÷', '\div '), '−', '-'), '°', '^\circ '), 'π', '\pi ')) end) || more order by i), '[]')
  from unnest(string_to_array(replace(line, '**', ''), '$')) with ordinality z (x, i) where x <> '' $$;
create function private.old_lines(list jsonb, ending jsonb) returns jsonb
language sql immutable set search_path = '' as $$
  select coalesce(jsonb_agg(op order by i, j), '[]') from jsonb_array_elements_text(list) with ordinality l (line, i),
    jsonb_array_elements(private.old_line(line) || ending) with ordinality o (op, j) $$;
create function private.old_explanation(lesson jsonb) returns jsonb
language plpgsql immutable security definer set search_path = '' as $$
declare ops jsonb; s jsonb; x jsonb; nl jsonb := '[{"insert": "\n"}]'; bold jsonb := '{"attributes": {"bold": true}}';
  item jsonb := '[{"insert": "\n", "attributes": {"list": "ordered"}}]'; middle jsonb := '[{"insert": "\n", "attributes": {"align": "center"}}]';
begin
  ops := private.old_line(lesson->>'idea') || nl || nl;
  for s in select * from jsonb_array_elements(lesson->'sections') loop
    if s ? 'label' then ops := ops || private.old_line(s->>'label', bold) || nl; end if;
    ops := ops || private.old_lines(coalesce(s->'formula', '[]'), middle);
    for x in select * from jsonb_array_elements(coalesce(s->'learn', '[]')) loop
      ops := ops || private.old_line(x->>'title', bold) || nl || private.old_lines(x->'text', nl) || private.old_lines(coalesce(x->'math', '[]'), middle) || private.old_lines(coalesce(x->'after', '[]'), nl);
    end loop;
    if jsonb_array_length(coalesce(s->'steps', '[]')) > 0 then
      ops := ops || private.old_line('Example: ', bold) || private.old_line(s->>'problem') || nl;
      for x in select * from jsonb_array_elements(s->'steps') loop
        ops := ops || private.old_lines(case when x ? 'do' then jsonb_build_array(x->'do') else '[]' end || coalesce(x->'math', '[]'), item);
      end loop;
      ops := ops || private.old_line('Answer: ', bold) || private.old_line(s->>'answer') || nl;
    end if;
    if s ? 'table' then
      ops := ops || private.old_line(s->'table'->>'title', bold) || nl;
      for x in select * from jsonb_array_elements(s->'table'->'rows') loop
        ops := ops || private.old_line((select string_agg(cell, ' | ' order by i) from jsonb_array_elements_text(x) with ordinality c (cell, i))) || nl;
      end loop;
    end if;
    ops := ops || nl;
  end loop;
  return jsonb_build_object('ops', ops);
end $$;
revoke all on function private.old_line(text, jsonb), private.old_lines(jsonb, jsonb), private.old_explanation(jsonb)
from public, anon, authenticated;
grant execute on function private.old_explanation(jsonb) to anon, authenticated, service_role;

create or replace view public.mathgen_models_view as
select model.created_at, model.id, model.name, model.category_name, model.display_name, model.display_image,
  model.difficulty,
  case when page.lesson @? '$.sections[*].chart' then model.explanation
    else private.old_explanation(page.lesson)::text end as explanation, model."order"
from public.mathgen_models model
left join public.trick_pages page on page.model_id = model.id
where not model.hidden and model.format <> 'estimate';

-- 2. The results on the page for parents name the subject again, such as "Number Sense Competition". The
-- migration 20261230003000 did that, and 20261230100000 made the function anew from an older text.
-- To undo: take it from 20261230100000.
create or replace function public.parents_page_of(email text)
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

-- 3. A parent can also agree in an iPhone app up to 1.4.0, to only the competitions or only the tutor. Then the
-- account waits for no one either: its scores are saved, and the job forget-unanswered-parents leaves it alone.
-- To undo: drop function private.stop_waiting() cascade.
create function private.stop_waiting() returns trigger
language plpgsql security definer set search_path = ''
as $$
begin
  delete from private.parent_waiting where account_id = new.account_id;
  return new;
end;
$$;
revoke all on function private.stop_waiting() from public, anon, authenticated;
create trigger stop_waiting after insert or update of agreed_at on public.tournament_students
  for each row when (new.agreed_at is not null) execute function private.stop_waiting();
create trigger stop_waiting after insert or update of agreed_at on public.tutor_permissions
  for each row when (new.agreed_at is not null) execute function private.stop_waiting();

-- 4. Copies of topics and hidden tests that were made to undo a change, after the job drop-old-trick-copies was
-- written. They have no data of people, and go on the same day.
-- To keep them: select cron.unschedule('drop-newer-trick-copies');
select cron.schedule('drop-newer-trick-copies', '36 10 31 1 *', $job$
  drop table if exists
    private.before_10101_contests, private.before_10101_models, private.before_10101_pages,
    private.before_10101_search, private.before_10101_versions,
    private.before_15_odd_20261230, private.before_75_fours_20261230, private.before_ending_in_99_20261230,
    private.before_cubes_contests, private.before_cubes_models, private.before_cubes_pages,
    private.before_cubes_search, private.before_cubes_versions,
    private.before_minus_power_20261231, private.before_drop_contest_plans,
    private.before_topic_check_20261230_models, private.before_topic_check_20261230_pages,
    private.before_topic_check_20261230_versions;
  select cron.unschedule('drop-newer-trick-copies');
$job$);
