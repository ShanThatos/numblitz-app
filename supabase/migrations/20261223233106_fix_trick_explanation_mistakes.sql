-- Corrects wrong answers and garbled text in the trick explanations.
-- Stops without changing anything if a passage is missing or appears twice.
-- To undo, swap old_text and new_text.
do $$
declare
  fix record;
  current_text text;
begin
  for fix in
    select * from (values
      ('squares', $fix$1^1 = 1$fix$, $fix$1^2 = 1$fix$),
      ('squares', $fix$17^2=284$fix$, $fix$17^2=289$fix$),
      ('cubes_higher_powers', $fix$12^3 = 1378$fix$, $fix$12^3 = 1728$fix$),
      ('multiplying_by_5', $fix$37 \\div 5 = 18R1$fix$, $fix$37 \\div 2 = 18R1$fix$),
      ('multiplying_by_11', $fix$"9267"$fix$, $fix$"92675"$fix$),
      ('multiplying_by_11', $fix$3 + 9 + \\boxed{1} = 13"}},{"insert":" "},{"insert":{"softbreak":true}},{"insert":"\tWrite down "},{"attributes":{"underline":true},"insert":"7"$fix$, $fix$3 + 9 + \\boxed{1} = 13"}},{"insert":" "},{"insert":{"softbreak":true}},{"insert":"\tWrite down "},{"attributes":{"underline":true},"insert":"3"$fix$),
      ('multiplying_by_11', $fix$"26778"$fix$, $fix$"26378"$fix$),
      ('multiplying_same_tens_units_sum_to_10', $fix$(12 + 1) = 132$fix$, $fix$(12 + 1) = 156$fix$),
      ('multiplying_same_tens_units_sum_to_10', $fix$underline{132}$fix$, $fix$underline{156}$fix$),
      ('multiplying_same_tens_units_sum_to_10', $fix$underline{13209}$fix$, $fix$underline{15609}$fix$),
      ('sum_of_reciprocals', $fix$the numerator and denominator of a fraction is switched$fix$, $fix$the numerator and denominator of a fraction are switched$fix$),
      ('greatest_common_divisor', $fix$Lets find$fix$, $fix$Let's find$fix$),
      ('least_common_multiple', $fix$Lets find the LCM of \n\nLets find the GCD of 25$fix$, $fix$Let's find the LCM of 25$fix$)
    ) as fixes (model_name, old_text, new_text)
  loop
    select explanation into strict current_text
    from public.mathgen_models
    where name = fix.model_name
    for update;

    if (length(current_text) - length(replace(current_text, fix.old_text, '')))
      <> length(fix.old_text) then
      raise exception 'Expected one match in %: %', fix.model_name, fix.old_text;
    end if;

    current_text := replace(current_text, fix.old_text, fix.new_text);
    perform current_text::json;

    update public.mathgen_models
    set explanation = current_text
    where name = fix.model_name;
  end loop;
end
$$;
