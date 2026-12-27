-- General math for grades 3 to 5: 50 questions with five choices, in 40 minutes, as a practice test and
-- as a test to print. The Edge Function `contest` makes them. Competitions still have general math only
-- for grades 6 to 8: the check `contests_math_level_check` stays. `tournament_entries`,
-- `practice_scores` and `printed_tests` already take them, because there the level is free.
--
-- General math picked evenly among its versions. Now each can have a chance there too, as in number
-- sense. All values are private and are added by hand. The function from before this ignores the columns.
-- To undo: deploy the function of the commit before, then drop the three columns.
alter table public.trick_versions
  add column elementary_math int2[] check (
    cardinality(elementary_math) = 2 and 1 <= elementary_math[1]
    and elementary_math[1] <= elementary_math[2] and elementary_math[2] <= 50
  ),
  add column math_chance int2 check (math_chance > 0),
  add column elementary_math_chance int2 check (elementary_math_chance > 0);

comment on column public.trick_versions.math is
  'The first and last question of a general math test of middle school that it suits, or null if it is never there.';
comment on column public.trick_versions.elementary_math is
  'The first and last question of a general math test of elementary school that it suits, or null if it is never there.';
comment on column public.trick_versions.math_chance is
  'How often general math tests of middle school ask it, compared with 100, the usual chance. Null is 100.';
comment on column public.trick_versions.elementary_math_chance is
  'How often general math tests of elementary school ask it, compared with 100, the usual chance. Null is 100.';

-- Some questions of a test now have no page to learn from. They go by the name "warmup", and only
-- `made` says which code made them, so stored solutions must be found by that too.
-- To undo: run this function again as it is in refresh_printed_solutions_with_tricks.
create or replace function private.forget_printed_solutions_of_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.printed_files as f
  using public.printed_tests as t
  where t.id = f.test_id
    and f.file <> 'test'
    and (
      t.questions @> jsonb_build_array(jsonb_build_object('made', jsonb_build_object('by', new.name)))
      or exists (
        -- Older questions name the whole trick, and its code may be in several parts.
        with recursive tricks (name) as (
          select new.name::text
          union
          select m.name::text
          from tricks as part
          join public.mathgen_models as m
            on m.code ~ '^\s*@group\s' and part.name = any (regexp_split_to_array(m.code, '\s+'))
        )
        select 1 from tricks where t.questions @> jsonb_build_array(jsonb_build_object('name', tricks.name))
      )
    );
  return null;
end $$;
