-- Shows Multiplying by 111 and three new tricks, each after its closest relative.
-- To undo, set hidden = true for the four names in the last statement.

-- The quiz only uses round middle numbers, because the FOIL trick already covers the others.
update public.mathgen_models
set explanation = regexp_replace(
  replace(explanation, '"Ex [4]"', '"Ex [3]"'),
  'The middle can also end in 5\..*(Big numbers work)', '\1')
where name = 'products_around_middle_number' and hidden;

update public.mathgen_models
set display_name = E'Polygonal Numbers\nPentagonal, Hexagonal and More'
where name = 'polygonal_numbers';

update public.mathgen_models set "order" = "order" + 1
where not hidden and (
  (category_name = 'multiplying' and "order" > 6)
  or (category_name = 'strategies' and "order" > 5));

update public.mathgen_models as m
set hidden = false, "order" = t.position
from (values
  ('multiplying_by_111', 7),
  ('products_around_middle_number', 6),
  ('percent_of_number', 6),
  ('polygonal_numbers', 6)
) as t (name, position)
where m.name = t.name;
