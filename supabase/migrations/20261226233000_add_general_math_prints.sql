-- Tests to print can be general math too: 50 questions with five choices. Number sense tests still
-- can't have any choices.
-- To undo: delete the general math tests, drop the column `subject` (and the checks with it), and add
-- `printed_tests_without_choices` again as in the migration `keep_choices_out_of_number_sense`.

alter table public.printed_tests
  add column subject text not null default 'number_sense' check (subject in ('number_sense', 'math'));

alter table public.printed_tests drop constraint printed_tests_without_choices;
alter table public.printed_tests add constraint printed_tests_number_sense_without_choices check (
  subject <> 'number_sense'
  or not jsonb_path_exists(questions, 'strict $[*] ? (@.choices.type() == "array" || @.format == "multiplechoice")')
);
