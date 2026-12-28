-- Every student in the tutor has a note now, not only accounts with a row in tutor_notes (Shanth's wish,
-- December 28, 2026). The row comes with the first thing that the tutor learned, and goes when a parent clears
-- or closes the tutor.
--
-- What a parent agrees to is now number 2: both emails and the privacy policy tell about the note. Whoever
-- agreed to number 1 is asked again before the tutor opens. That was no family yet, only our own accounts, which
-- were raised by hand just before this.
--
-- To undo: the function `tutor` back on commit 8a97f0d of numblitz-server, and 2 back to 1 in both functions.
-- Changed in their live definitions, because other changes to them may not be on main yet.
do $$
declare
  change record;
  old text;
begin
  for change in select * from (values
    ('public.tutor_access_of(uuid,boolean)'::regprocedure,
      'permission.terms >= 1', 'permission.terms >= 2'),
    ('private.make_test_account(text[],integer,text,integer,text,text)'::regprocedure,
      'gen_random_uuid(), 1, now(), ''none''', 'gen_random_uuid(), 2, now(), ''none''')
  ) changes (function, before, after) loop
    old := pg_get_functiondef(change.function);
    if array_length(string_to_array(old, change.before), 1) is distinct from 2 then
      raise exception '% is not as expected', change.function;
    end if;
    execute replace(old, change.before, change.after);
  end loop;
end $$;
