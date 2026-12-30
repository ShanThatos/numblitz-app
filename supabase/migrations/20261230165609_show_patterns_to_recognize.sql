-- The pattern to recognize, above the formula (content/lessons/README.md).
update public.trick_pages as page
set lesson = jsonb_set(page.lesson, array['sections', new.section::text, 'pattern'], new.pattern::jsonb)
from public.mathgen_models as trick, (values
  ('multiplying_fractions_same_number_numerator', 0, '{"numbers":[{"text":"8","on":"a"},{"text":"×"},{"top":{"text":"8","on":"a"},"bottom":{"text":"11"}}],"marks":[{"name":"a","label":"Same"}]}'),
  ('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', 0, '{"numbers":[{"text":"4","on":"a"},{"top":{"text":"2"},"bottom":{"text":"5"},"on":"b"},{"text":"×"},{"text":"4","on":"a"},{"top":{"text":"3"},"bottom":{"text":"5"},"on":"b"}],"marks":[{"name":"a","label":"Same"},{"name":"b","label":"Add to 1","isBelow":true}]}'),
  ('look_alike_fractions', 0, '{"numbers":[{"top":{"text":"5","on":"a"},"bottom":{"text":"9","on":"b"}},{"text":"−"},{"top":{"text":"11","on":"a"},"bottom":{"text":"17","on":"b"}}],"marks":[{"name":"a","label":"× 2, then + 1","hasArrow":true},{"name":"b","label":"× 2, then − 1","isBelow":true,"hasArrow":true}]}'),
  ('adding_squares', 1, '{"numbers":[{"text":"2","on":"a"},{"text":"4","on":"b"},{"text":"2","isRaised":true},{"text":"+"},{"text":"3","on":"b"},{"text":"8","on":"a"},{"text":"2","isRaised":true}],"marks":[{"name":"b","label":"1 less","hasArrow":true},{"name":"a","label":"Add to 10","isBelow":true}]}'),
  ('telescoping_infinite_sums', 0, '{"numbers":[{"top":{"text":"1"},"bottom":{"text":"2","on":"a"}},{"text":"+"},{"top":{"text":"1"},"bottom":{"text":"6","on":"b"}},{"text":"+"},{"top":{"text":"1"},"bottom":{"text":"12","on":"c"}},{"text":"+"},{"top":{"text":"1"},"bottom":{"text":"20","on":"d"}}],"marks":[{"name":"a","label":"1 × 2","isBelow":true},{"name":"b","label":"2 × 3","isBelow":true},{"name":"c","label":"3 × 4","isBelow":true},{"name":"d","label":"4 × 5","isBelow":true}]}'),
  ('fibonacci_sums', 0, '{"numbers":[{"text":"3","on":"a"},{"text":"+"},{"text":"5","on":"ab"},{"text":"+"},{"text":"8","on":"b"},{"text":"+"},{"text":"13"},{"text":"+"},{"text":"…"}],"marks":[{"name":"a","label":"Add to 8"},{"name":"b","label":"Add to 13","isBelow":true}]}'),
  ('multiplying_by_143', 1, '{"numbers":[{"text":"63","on":"a"},{"text":"×"},{"text":"286","on":"b"}],"marks":[{"name":"a","label":"7 × 9","isBelow":true},{"name":"b","label":"2 × 143","isBelow":true}]}'),
  ('multiplying_by_10101', 1, '{"numbers":[{"text":"91","on":"a"},{"text":"×"},{"text":"111","on":"b"}],"marks":[{"name":"a","label":"7 × 13","isBelow":true},{"name":"b","label":"3 × 37","isBelow":true}]}'),
  ('multiplying_same_tens_units_sum_to_10', 0, '{"numbers":[{"text":"4","on":"a"},{"text":"3","on":"b"},{"text":"×"},{"text":"4","on":"a"},{"text":"7","on":"b"}],"marks":[{"name":"a","label":"Same"},{"name":"b","label":"Add to 10","isBelow":true}]}'),
  ('multiplying_tens_sum_to_10_same_units', 0, '{"numbers":[{"text":"7","on":"a"},{"text":"8","on":"b"},{"text":"×"},{"text":"3","on":"a"},{"text":"8","on":"b"}],"marks":[{"name":"b","label":"Same"},{"name":"a","label":"Add to 10","isBelow":true}]}')
) as new (name, section, pattern)
where trick.name = new.name and page.model_id = trick.id;

-- The picture says "Add to 10" now.
update public.trick_pages as page
set lesson = page.lesson #- '{sections,0,letters}'
from public.mathgen_models as trick
where page.model_id = trick.id
  and trick.name in ('multiplying_same_tens_units_sum_to_10', 'multiplying_tens_sum_to_10_same_units');
