-- Learn has three tabs: Mental math, Concepts and Problem solving (the owner's
-- choice, December 27, 2026). Each drawer belongs to one of them. Fractions and
-- powers are split between the first two. Concepts get a line on what is inside.
-- Apps from before it show the same drawers in one list. A drawer without pages
-- doesn't show.
-- Elementary has no "Harder ones" any more (the owner's wish the same day):
-- `elementary` is 'main' or null, and each drawer goes from easier to harder.
-- To undo: the drawers from before are at the end of this file, and the view is
-- in the migration find_topics_inside_pages.
alter table public.trick_families
  add column tab text not null default 'mental'
  check (tab in ('mental', 'concepts', 'problems'));
alter table public.trick_families alter column tab drop default;

insert into public.trick_families (name, display_name, "order", tab) values
  ('times', 'Multiplying by X', 0, 'mental'),
  ('two-numbers', 'Multiplying Strategies', 1, 'mental'),
  ('squares', 'Squares and Cubes', 2, 'mental'),
  ('fraction-shortcuts', 'Fraction Shortcuts', 3, 'mental'),
  ('patterns', 'Sums and Patterns', 4, 'mental'),
  ('fractions', 'Fractions and Percents', 5, 'concepts'),
  ('factors', 'Factors and Primes', 6, 'concepts'),
  ('algebra', 'Algebra and Graphs', 7, 'concepts'),
  ('shapes', 'Shapes and Measuring', 8, 'concepts'),
  ('counting', 'Counting and Averages', 9, 'concepts'),
  ('bases', 'Bases and Roman Numerals', 10, 'concepts'),
  ('counting-strategies', 'Counting Strategies', 11, 'problems'),
  ('algebra-geometry-strategies', 'Algebra and Geometry Strategies', 12, 'problems')
on conflict (name) do update set
  display_name = excluded.display_name,
  "order" = excluded."order",
  tab = excluded.tab;

-- Easier pages come first in each drawer, going by where tests ask them. The
-- numbers to multiply by stay in their own order.
update public.trick_pages as page
set family = new.family, "order" = new."order"
from public.mathgen_models as trick, (values
  ('multiplying_by_5', 'times', 0),
  ('multiplying_by_11', 'times', 1),
  ('multiplying_by_15', 'times', 2),
  ('multiplying_by_25', 'times', 3),
  ('multiplying_by_50', 'times', 4),
  ('multiplying_by_75', 'times', 5),
  ('multiplying_by_101', 'times', 6),
  ('multiplying_by_125', 'times', 7),
  ('multiplying_by_143', 'times', 8),
  ('double_and_half', 'two-numbers', 0),
  ('distributive_property', 'two-numbers', 1),
  ('multiplying_two_numbers_ending_in_5', 'two-numbers', 2),
  ('multiplying_same_tens_units_sum_to_10', 'two-numbers', 3),
  ('multiplying_tens_sum_to_10_same_units', 'two-numbers', 4),
  ('multiplying_slightly_greater_than_100', 'two-numbers', 5),
  ('multiplying_slightly_smaller_than_100', 'two-numbers', 6),
  ('2_digit_multiplication_foil', 'two-numbers', 7),
  ('multiplying_one_smaller_one_greater_than_100', 'two-numbers', 8),
  ('squares', 'squares', 0),
  ('squaring_ending_in_5', 'squares', 1),
  ('squaring_40_to_50', 'squares', 2),
  ('squaring_50_to_60', 'squares', 3),
  ('cubes_higher_powers', 'squares', 4),
  ('difference_of_squares', 'squares', 5),
  ('adding_squares', 'squares', 6),
  ('comparing_fractions', 'fraction-shortcuts', 0),
  ('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', 'fraction-shortcuts', 1),
  ('sum_of_reciprocals', 'fraction-shortcuts', 2),
  ('foil_multiplying_mixed_numbers_easy', 'fraction-shortcuts', 3),
  ('multiplying_fractions_same_number_numerator', 'fraction-shortcuts', 4),
  ('arithmetic_sequence_nth_term', 'patterns', 0),
  ('sum_1_to_n', 'patterns', 1),
  ('sum_evens_2_to_n', 'patterns', 2),
  ('sum_odds_1_to_n', 'patterns', 3),
  ('sum_arithmetic_sequence', 'patterns', 4),
  ('polygonal_numbers', 'patterns', 5),
  ('sum_squares_cubes_1_to_n', 'patterns', 6),
  ('fibonacci_sums', 'patterns', 7),
  ('telescoping_infinite_sums', 'patterns', 8),
  ('fractions_decimals_percents', 'fractions', 0),
  ('adding_subtracting_fractions', 'fractions', 1),
  ('percent_of_number', 'fractions', 2),
  ('ratios_rates', 'fractions', 3),
  ('repeating_decimals', 'fractions', 4),
  ('divisibility_rules', 'factors', 0),
  ('prime_numbers', 'factors', 1),
  ('greatest_common_divisor', 'factors', 2),
  ('least_common_multiple', 'factors', 3),
  ('remainders', 'factors', 4),
  ('divisors', 'factors', 5),
  ('order_of_operations', 'algebra', 0),
  ('solving_for_x', 'algebra', 1),
  ('absolute_value', 'algebra', 2),
  ('two_equations', 'algebra', 3),
  ('slope_midpoint_distance', 'algebra', 4),
  ('simplifying_square_roots', 'algebra', 5),
  ('exponent_rules', 'algebra', 6),
  ('factoring_expanding', 'algebra', 7),
  ('quadratic_roots', 'algebra', 8),
  ('unit_conversions', 'shapes', 0),
  ('area_perimeter_volume', 'shapes', 1),
  ('angles_polygons', 'shapes', 2),
  ('solids', 'shapes', 3),
  ('right_triangles', 'shapes', 4),
  ('averages', 'counting', 0),
  ('median_quartiles_spread', 'counting', 1),
  ('factorials', 'counting', 2),
  ('counting_probability', 'counting', 3),
  ('roman_numerals', 'bases', 0),
  ('converting_between_bases', 'bases', 1),
  ('special_base_conversions', 'bases', 2),
  ('addition_subtraction_bases', 'bases', 3)
) as new (name, family, "order")
where trick.name = new.name and page.model_id = trick.id;

update public.trick_pages as page
set lesson = page.lesson || jsonb_build_object('inside', new.inside)
from public.mathgen_models as trick, (values
  ('fractions_decimals_percents', 'One amount, three ways'),
  ('repeating_decimals', 'All repeat, some repeat'),
  ('adding_subtracting_fractions', 'Fractions, mixed numbers'),
  ('percent_of_number', 'Discounts, tax, simple interest'),
  ('ratios_rates', 'Sharing, speed, working together'),
  ('prime_numbers', 'The primes to know by heart'),
  ('divisibility_rules', 'By 3, 4, 6, 8, 9, 11'),
  ('remainders', 'Powers and long expressions'),
  ('divisors', 'Prime factorization, how many factors'),
  ('greatest_common_divisor', 'GCD, also called GCF'),
  ('least_common_multiple', 'LCM'),
  ('order_of_operations', 'PEMDAS, negative numbers'),
  ('solving_for_x', 'Proportions, inequalities, functions'),
  ('absolute_value', 'Equations, inequalities'),
  ('two_equations', 'Systems, coins and tickets'),
  ('slope_midpoint_distance', 'Lines on a graph'),
  ('quadratic_roots', 'Sum and product, vertex'),
  ('factoring_expanding', 'Perfect squares, remainders'),
  ('exponent_rules', 'Same base, last digit'),
  ('simplifying_square_roots', 'Add, multiply, divide roots'),
  ('area_perimeter_volume', 'Circles, triangles, cylinders'),
  ('right_triangles', 'Pythagorean theorem, 45-45-90'),
  ('angles_polygons', 'Diagonals, clock hands'),
  ('solids', 'Faces, edges, vertices'),
  ('unit_conversions', 'Feet, liters, temperature, coins'),
  ('factorials', 'Dividing and adding them'),
  ('counting_probability', 'Combinations, permutations'),
  ('averages', 'Mean, a missing number'),
  ('median_quartiles_spread', 'Median, range'),
  ('converting_between_bases', 'To and from base 10'),
  ('special_base_conversions', 'Between 2, 4, 8 and 3, 9'),
  ('addition_subtraction_bases', 'Different bases too'),
  ('roman_numerals', 'To and from Roman')
) as new (name, inside)
where trick.name = new.name and page.model_id = trick.id;

create or replace view public.tricks_view as
select
  models.id,
  models.name,
  models.category_name,
  pages.title,
  pages.family,
  pages."order",
  pages.example,
  pages.typing,
  pages.page,
  pages.lesson,
  (
    select case when count(versions.elementary) > 0 then 'main' end
    from public.trick_versions versions
    where versions.trick = models.name
  ) as elementary,
  jsonb_build_object(
    'find', pages.lesson -> 'find',
    'tabs', (
      select jsonb_agg(jsonb_build_object(
        'label', section -> 'label',
        'find', section -> 'find',
        'problem', section -> 'problem'
      ) order by place)
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality as parts (section, place)
    )
  ) as topics,
  pages.lesson ->> 'inside' as inside
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;

-- The drawers from before, in their order. Squares and Powers was the name of
-- squares, and Number Patterns that of patterns.
--   times: 5, 11, 15, 25, 50, 75, 101, 125, 143 (as now)
--   two-numbers: 2_digit_multiplication_foil, double_and_half,
--     multiplying_same_tens_units_sum_to_10,
--     multiplying_tens_sum_to_10_same_units,
--     multiplying_two_numbers_ending_in_5,
--     multiplying_slightly_smaller_than_100,
--     multiplying_slightly_greater_than_100,
--     multiplying_one_smaller_one_greater_than_100, distributive_property
--   squares: squares, cubes_higher_powers, exponent_rules,
--     simplifying_square_roots, squaring_ending_in_5, squaring_40_to_50,
--     squaring_50_to_60, difference_of_squares, adding_squares
--   fractions: fractions_decimals_percents, repeating_decimals,
--     adding_subtracting_fractions, comparing_fractions,
--     sum_of_reciprocals, multiplying_fractions_same_number_numerator,
--     multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1,
--     foil_multiplying_mixed_numbers_easy, percent_of_number, ratios_rates
--   factors: prime_numbers, divisibility_rules, remainders, divisors,
--     greatest_common_divisor, least_common_multiple
--   shapes: area_perimeter_volume, right_triangles, angles_polygons,
--     solids, unit_conversions
--   algebra: order_of_operations, solving_for_x, absolute_value,
--     two_equations, slope_midpoint_distance, quadratic_roots,
--     factoring_expanding
--   patterns: sum_1_to_n, sum_odds_1_to_n, sum_evens_2_to_n,
--     sum_arithmetic_sequence, fibonacci_sums, sum_squares_cubes_1_to_n,
--     arithmetic_sequence_nth_term, polygonal_numbers,
--     telescoping_infinite_sums
--   counting: factorials, counting_probability, averages,
--     median_quartiles_spread
--   bases: converting_between_bases, special_base_conversions,
--     addition_subtraction_bases, roman_numerals
