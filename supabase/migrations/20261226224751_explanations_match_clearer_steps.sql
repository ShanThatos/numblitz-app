-- The explanations use the same words as the clearer worked steps. The text comes from
-- content/lessons. Each row replaces one sentence in the lesson of one trick.
do $do$
declare
  edit record;
begin
  for edit in
    select * from (values
('2_digit_multiplication_foil', $t$"**First:** multiply the ones digits, $b \\times d$. Write the ones digit and carry the rest."$t$, $t$"**Ones:** multiply the ones digits, $b \\times d$. Write the ones digit and carry the rest."$t$),
('2_digit_multiplication_foil', $t$"**Outer and Inner:** multiply $a \\times d$ and $b \\times c$. Add them, plus any carry. Write the ones digit and carry the rest."$t$, $t$"**Cross:** multiply $a \\times d$ and $b \\times c$. Add them, plus any carry. Write the ones digit and carry the rest."$t$),
('2_digit_multiplication_foil', $t$"**Last:** multiply the tens digits, $a \\times c$. Add any carry and write it all."$t$, $t$"**Tens:** multiply the tens digits, $a \\times c$. Add any carry and write it all."$t$),
('2_digit_multiplication_foil', $t$"Last"$t$, $t$"Tens"$t$),
('2_digit_multiplication_foil', $t$"Outer $+$ Inner"$t$, $t$"Cross"$t$),
('2_digit_multiplication_foil', $t$"First"$t$, $t$"Ones"$t$),
('comparing_fractions', $t$"Which fraction is larger, or smaller? Cross multiply upwards and compare."$t$, $t$"Which fraction is larger, or smaller? Cross multiply and compare."$t$),
('factoring_expanding', $t$"Multiply two brackets, or go back and find them. It is FOIL with a letter in it."$t$, $t$"Multiply two pairs of parentheses, or go back and find them. It is FOIL with a letter in it."$t$),
('factoring_expanding', $t$"Expanding: from brackets to terms"$t$, $t$"Expanding: from parentheses to terms"$t$),
('factoring_expanding', $t$"Factoring: from terms to brackets"$t$, $t$"Factoring: from terms to parentheses"$t$),
('factoring_expanding', $t$"Two numbers can only multiply to 0 if one of them is 0. So brackets show you which $x$ makes it all 0."$t$, $t$"Two numbers can only multiply to 0 if one of them is 0. So parentheses show you which $x$ makes it all 0."$t$),
('factoring_expanding', $t$"**Expanding: from brackets to terms**"$t$, $t$"**Expanding: from parentheses to terms**"$t$),
('factoring_expanding', $t$"**Factoring: from terms to brackets**"$t$, $t$"**Factoring: from terms to parentheses**"$t$),
('factoring_expanding', $t$"Put each one in a bracket with $x$."$t$, $t$"Put each one in parentheses with $x$."$t$),
('factoring_expanding', $t$"Both brackets are the same"$t$, $t$"Both pairs are the same"$t$),
('factoring_expanding', $t$"Put 3 in place of $x$. The first bracket is 0, so everything goes away except the remainder, 17. You never have to divide."$t$, $t$"Put 3 in place of $x$. The first pair of parentheses is 0, so everything goes away except the remainder, 17. You never have to divide."$t$),
('foil_multiplying_mixed_numbers_easy', $t$"**First:** multiply the fractions. Write it down."$t$, $t$"**Fractions:** multiply them. Write it down."$t$),
('foil_multiplying_mixed_numbers_easy', $t$"**Outer and Inner:** multiply each whole number by the other fraction. Add them and carry it."$t$, $t$"**Cross:** multiply each whole number by the other fraction. Add them and carry it."$t$),
('foil_multiplying_mixed_numbers_easy', $t$"**Last:** multiply the whole numbers. Add the carry and write it down."$t$, $t$"**Whole numbers:** multiply them. Add the carry and write it down."$t$),
('foil_multiplying_mixed_numbers_easy', $t$"Last"$t$, $t$"Whole numbers"$t$),
('foil_multiplying_mixed_numbers_easy', $t$"Outer $+$ Inner"$t$, $t$"Cross"$t$),
('foil_multiplying_mixed_numbers_easy', $t$"First"$t$, $t$"Fractions"$t$),
('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', $t$"Multiply the whole number by itself plus 1. Write it down."$t$, $t$"Multiply the whole number by the next number. Write it down."$t$),
('multiplying_one_smaller_one_greater_than_100', $t$"If the two distances multiply to more than 100, use another method."$t$, $t$"Or find it in one line: $96 + 5 = 101$, so start with 10100. Then take away $4 × 5$: $10100 − 20 = 10080$. This works for any distances."$t$),
('multiplying_same_tens_units_sum_to_10', $t$"Multiply the tens digit by itself plus 1. Write it down."$t$, $t$"Multiply the tens digit by the next number. Write it down."$t$),
('order_of_operations', $t$"Brackets change the order"$t$, $t$"Parentheses change the order"$t$),
('order_of_operations', $t$"When you want the $+$ first, put it in brackets."$t$, $t$"When you want the $+$ first, put it in parentheses."$t$),
('order_of_operations', $t$"**Brackets change the order**"$t$, $t$"**Parentheses change the order**"$t$),
('order_of_operations', $t$"Do the brackets first, then the powers."$t$, $t$"Do the parentheses first, then the powers."$t$),
('order_of_operations', $t$"brackets"$t$, $t$"parentheses"$t$),
('order_of_operations', $t$"Brackets & powers"$t$, $t$"Parentheses & powers"$t$),
('order_of_operations', $t$"Brackets change the answer"$t$, $t$"Parentheses change the answer"$t$),
('quadratic_roots', $t$"When two brackets multiply to 0, one of them must be 0."$t$, $t$"When two pairs of parentheses multiply to 0, one of them must be 0."$t$),
('quadratic_roots', $t$"With a bracket: just read it"$t$, $t$"With parentheses: just read it"$t$),
('solving_for_x', $t$"Brackets: undo the $×$ first"$t$, $t$"Parentheses: undo the $×$ first"$t$),
('solving_for_x', $t$"$42 ÷ 6 = 7$, because the $×$ is outside the brackets"$t$, $t$"$42 ÷ 6 = 7$, because the $×$ is outside the parentheses"$t$),
('squaring_ending_in_5', $t$"Ignore the 5. Multiply what is left by itself plus 1. Write it down."$t$, $t$"Ignore the 5. Multiply what is left by the next number. Write it down."$t$),
('unit_conversions', $t${"do": "Find the number that joins the units.", "math": ["$15$ miles per hour $= 22$ feet per second"]}$t$, $t${"do": "Start from the fact that links the two units.", "math": ["$15$ miles per hour $= 22$ feet per second"]}$t$),
('unit_conversions', $t$"Find the number that joins the units."$t$, $t$"Find how many of the smaller unit make the bigger one."$t$),
('unit_conversions', $t$"Find the number that joins the units: 10, 100 or 1000."$t$, $t$"Find how many of the smaller unit make the bigger one: 10, 100 or 1000."$t$)
    ) as edits (trick, old, new)
  loop
    update public.trick_pages as page
    set lesson = replace(page.lesson::text, edit.old, edit.new)::jsonb
    from public.mathgen_models as trick
    where trick.name = edit.trick and page.model_id = trick.id
      and position(edit.old in page.lesson::text) > 0;
    if not found then
      raise exception 'Nothing to replace in %: %', edit.trick, edit.old;
    end if;
  end loop;

  update public.trick_pages as page
  set lesson = jsonb_insert(page.lesson, '{sections,1,tip}', to_jsonb($t$No common factor in the denominators, as in $\frac{1}{3} + \frac{3}{4}$? Multiply them for the bottom, 12, and cross multiply for the top: $1 × 4 + 3 × 3 = 13$. That makes $\frac{13}{12}$.$t$::text))
  from public.mathgen_models as trick
  where trick.name = 'adding_subtracting_fractions' and page.model_id = trick.id;
end
$do$;
