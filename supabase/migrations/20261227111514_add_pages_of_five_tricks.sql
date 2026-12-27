-- Pages for five new tricks. They were added hidden first, and their code is not here because it is secret.

-- Multiplying Two Numbers Ending in 5
update public.trick_pages set "order" = "order" + 1 where family = 'two-numbers' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'multiplying_tens_sum_to_10_same_units' and page.family = 'two-numbers'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'two-numbers', before."order" + 1, 'Multiplying Two Numbers Ending in 5', '35 × 95', '{"*":"two-parts"}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'multiplying_two_numbers_ending_in_5' and m.name = 'multiplying_tens_sum_to_10_same_units' and before.family = 'two-numbers';

-- Solids: Faces, Edges & Vertices
update public.trick_pages set "order" = "order" + 1 where family = 'shapes' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'angles_polygons' and page.family = 'shapes'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'shapes', before."order" + 1, 'Solids: Faces, Edges & Vertices', 'Edges of a prism', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'solids' and m.name = 'angles_polygons' and before.family = 'shapes';

-- Absolute Value
update public.trick_pages set "order" = "order" + 1 where family = 'algebra' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'solving_for_x' and page.family = 'algebra'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'algebra', before."order" + 1, 'Absolute Value', '|x − 3| = 7', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'absolute_value' and m.name = 'solving_for_x' and before.family = 'algebra';

-- Remainders of Powers & Sums
update public.trick_pages set "order" = "order" + 1 where family = 'factors' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'divisibility_rules' and page.family = 'factors'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'factors', before."order" + 1, 'Remainders of Powers & Sums', '7^11 ÷ 12', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'remainders' and m.name = 'divisibility_rules' and before.family = 'factors';

-- Sum of a Fibonacci-Style Sequence
update public.trick_pages set "order" = "order" + 1 where family = 'patterns' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'sum_arithmetic_sequence' and page.family = 'patterns'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'patterns', before."order" + 1, 'Sum of a Fibonacci-Style Sequence', '3 + 5 + 8 + … + 89', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'fibonacci_sums' and m.name = 'sum_arithmetic_sequence' and before.family = 'patterns';

do $$ begin
  if (select count(*) from public.trick_pages page join public.mathgen_models m on m.id = page.model_id
      where m.name in ('multiplying_two_numbers_ending_in_5', 'solids', 'absolute_value', 'remainders', 'fibonacci_sums')) <> 5 then raise exception 'a page is missing'; end if;
end $$;
