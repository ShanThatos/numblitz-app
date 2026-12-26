-- Number sense tests have no multiple choice (the owner's wish): competitions, practice tests and
-- tests to print. The Edge Function `contest` already makes them so. These checks refuse any other
-- test, whoever saves it. Quizzes of one trick and general math keep their choices.
--
-- The rule is from December 25, 2026, 19:37 UTC. One hidden rehearsal and the owner's own answers to
-- it are older. They stay as they were taken.
-- To undo: drop the three constraints.

-- One saved test to print was made minutes before the rule. Its two questions with choices become
-- the same problems with an answer to write.
update public.printed_tests
set questions = jsonb_set(
  jsonb_set(
    questions,
    '{15}',
    questions -> 15 || '{"choices": null, "answer": "$\\frac{9}{11}$", "format": "fraction", "units": "(fraction)"}'
  ),
  '{22}',
  questions -> 22 || '{"question": "What is MMMCCLXVIII as an arabic numeral?", "choices": null, "answer": "$3268$", "format": "number"}'
)
where id = 'cbca372e-ade4-4ce3-8e46-1437ce33a04f'
  and questions -> 15 ->> 'question' = 'Which is larger, $\frac{2}{3}$ or $\frac{9}{11}$?'
  and questions -> 22 ->> 'question' = 'What is 3268 as a roman numeral?';

alter table public.printed_tests add constraint printed_tests_without_choices check (
  not jsonb_path_exists(questions, 'strict $[*] ? (@.choices.type() == "array" || @.format == "multiplechoice")')
);

alter table public.contests add constraint contests_number_sense_without_choices check (
  event <> 'number_sense'
  or opens_at < '2026-12-25 19:37:00+00'
  or not jsonb_path_exists(questions, 'strict $[*] ? (@.choices.type() == "array" || @.format == "multiplechoice")')
);

alter table public.tournament_entries add constraint entries_number_sense_without_choices check (
  subject <> 'number_sense'
  or started_at < '2026-12-25 19:37:00+00'
  or not jsonb_path_exists(questions, 'strict $[*] ? (@.choices.type() == "array" || @.format == "multiplechoice")')
);
