-- Quizzes, practice and custom quizzes to print follow the switch for elementary or middle school (the owner's
-- wish, December 2026). For elementary school, `level.ts` in numblitz-server uses the places that these problems
-- have on elementary tests, and this column where tests don't ask them. Tests ignore it.
-- The rows themselves are private, so they aren't here.
alter table public.trick_versions
  add column elementary_quiz smallint[]
  constraint trick_versions_elementary_quiz_check check (
    cardinality(elementary_quiz) = 2 and 1 <= elementary_quiz[1]
    and elementary_quiz[1] <= elementary_quiz[2] and elementary_quiz[2] <= 80
  );
comment on column public.trick_versions.elementary_quiz is
  'For quizzes of elementary school only: the first and last of 80 questions where its problems would suit a test. Wins over elementary.';

-- To undo it: put the function `problems` back, which stops asking for the column, and then
-- alter table public.trick_versions drop column elementary_quiz;
