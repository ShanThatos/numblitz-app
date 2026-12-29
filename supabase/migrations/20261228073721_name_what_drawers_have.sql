-- The drawers of Learn become math subjects (the owner's choice, December 28,
-- 2026). This is the first part, which changes nothing that people can see:
-- a drawer says what is inside, and in a long one the topics stand under short
-- headings, where some need only part of their names.
alter table public.trick_families
  add column about text not null default '',
  add column elementary_about text;
alter table public.trick_pages
  add column section text,
  add column short text;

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
        'label', parts.section -> 'label',
        'find', parts.section -> 'find',
        'problem', parts.section -> 'problem'
      ) order by parts.place)
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality as parts (section, place)
    )
  ) as topics,
  pages.lesson ->> 'inside' as inside,
  pages.timed,
  pages.section,
  pages.short
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden
  and (
    models.format <> 'estimate'
    or coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-client-info', '') not like '%react-native%'
    or nullif(current_setting('request.headers', true), '')::json ->> 'x-numblitz-estimates' is not null
  );

update public.trick_pages as page
set section = new.section, short = new.short
from public.mathgen_models as trick, (values
  ('multiplying_by_5', 'Multiplying by X', '5'),
  ('multiplying_by_11', 'Multiplying by X', '11'),
  ('multiplying_by_15', 'Multiplying by X', '15'),
  ('multiplying_by_25', 'Multiplying by X', '25'),
  ('multiplying_by_37', 'Multiplying by X', '37'),
  ('multiplying_by_50', 'Multiplying by X', '50'),
  ('multiplying_by_75', 'Multiplying by X', '75'),
  ('multiplying_by_99', 'Multiplying by X', '99'),
  ('multiplying_by_101', 'Multiplying by X', '101'),
  ('multiplying_by_125', 'Multiplying by X', '125'),
  ('multiplying_by_143', 'Multiplying by X', '143'),
  ('double_and_half', 'Any numbers', null),
  ('distributive_property', 'Any numbers', null),
  ('digit_by_digit', 'Any numbers', 'Digit by Digit'),
  ('2_digit_multiplication_foil', 'Any numbers', 'FOIL'),
  ('multiplying_two_numbers_ending_in_5', 'Special pairs', 'Both End in 5'),
  ('multiplying_same_tens_units_sum_to_10', 'Special pairs', null),
  ('multiplying_tens_sum_to_10_same_units', 'Special pairs', null),
  ('multiplying_slightly_greater_than_100', 'Near 100', 'Both Greater'),
  ('multiplying_slightly_smaller_than_100', 'Near 100', 'Both Smaller'),
  ('multiplying_one_smaller_one_greater_than_100', 'Near 100', 'One of Each'),
  ('dividing_by_11', 'Dividing by X', '11 & 111'),
  ('squares', 'Squaring', 'Squares by Heart'),
  ('squaring_ending_in_5', 'Squaring', 'Ending in 5'),
  ('squaring_40_to_50', 'Squaring', '40 to 50'),
  ('squaring_50_to_60', 'Squaring', '50 to 60'),
  ('cubes_higher_powers', 'Cubes and roots', null),
  ('large_square_roots', 'Cubes and roots', null),
  ('difference_of_squares', 'Adding and subtracting squares', null),
  ('adding_squares', 'Adding and subtracting squares', 'Adding Special Squares'),
  ('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', 'Multiplying', 'Same Whole Numbers'),
  ('foil_multiplying_mixed_numbers_easy', 'Multiplying', 'FOIL Mixed Numbers'),
  ('multiplying_fractions_same_number_numerator', 'Multiplying', 'Same Number & Numerator'),
  ('fractions_close_to_1', 'Multiplying', null),
  ('comparing_fractions', 'Comparing, adding, subtracting', null),
  ('sum_of_reciprocals', 'Comparing, adding, subtracting', null),
  ('look_alike_fractions', 'Comparing, adding, subtracting', 'Look-Alike Fractions'),
  ('sum_1_to_n', 'Sums from 1', '1 to n'),
  ('sum_evens_2_to_n', 'Sums from 1', 'Evens'),
  ('sum_odds_1_to_n', 'Sums from 1', 'Odds'),
  ('sum_squares_cubes_1_to_n', 'Sums from 1', 'Squares & Cubes'),
  ('sum_arithmetic_sequence', 'Sums of sequences', 'Arithmetic'),
  ('geometric_sums', 'Sums of sequences', 'Geometric'),
  ('alternating_sums', 'Sums of sequences', 'Alternating'),
  ('fibonacci_sums', 'Sums of sequences', 'Fibonacci-Style'),
  ('arithmetic_sequence_nth_term', 'Finding one term', null),
  ('polygonal_numbers', 'Finding one term', null),
  ('estimating_sums', 'Arithmetic', 'Sums'),
  ('estimating_products', 'Arithmetic', 'Products'),
  ('estimating_quotients', 'Arithmetic', 'Quotients'),
  ('estimating_percents', 'Arithmetic', 'Percents'),
  ('estimating_parts_of_100', 'Arithmetic', 'Decimals Like 14.2857'),
  ('estimating_powers', 'Powers and roots', 'Powers'),
  ('estimating_roots', 'Powers and roots', 'Roots'),
  ('estimating_pi_and_e', 'Powers and roots', 'π and e'),
  ('estimating_units', 'Measuring', 'Unit Conversions'),
  ('estimating_shapes', 'Measuring', 'Shapes'),
  ('place_value_rounding', 'Whole numbers and decimals', null),
  ('multiply_divide_decimals', 'Whole numbers and decimals', null),
  ('order_of_operations', 'Whole numbers and decimals', null),
  ('adding_subtracting_fractions', 'Fractions', 'Adding & Subtracting'),
  ('multiply_divide_fractions', 'Fractions', 'Multiplying & Dividing'),
  ('repeating_decimals', 'Fractions', null),
  ('fractions_decimals_percents', 'Percents and ratios', null),
  ('percent_of_number', 'Percents and ratios', null),
  ('ratios_rates', 'Percents and ratios', null),
  ('proportions', 'Percents and ratios', null),
  ('unit_conversions', 'Units and time', null),
  ('clock_times', 'Units and time', null),
  ('solving_for_x', 'Equations and inequalities', null),
  ('two_equations', 'Equations and inequalities', null),
  ('inequalities', 'Equations and inequalities', null),
  ('absolute_value', 'Equations and inequalities', null),
  ('quadratic_roots', 'Equations and inequalities', null),
  ('exponent_rules', 'Powers and roots', null),
  ('scientific_notation', 'Powers and roots', null),
  ('simplifying_square_roots', 'Powers and roots', null),
  ('logarithms', 'Powers and roots', null),
  ('powers_of_i', 'Powers and roots', null),
  ('factoring_expanding', 'Expressions', null),
  ('fractions_with_x', 'Expressions', null),
  ('matrices', 'Expressions', null),
  ('area_perimeter_volume', 'Shapes', null),
  ('angles_polygons', 'Shapes', null),
  ('clock_angles', 'Shapes', null),
  ('similar_shapes', 'Shapes', null),
  ('solids', 'Shapes', null),
  ('triangle_inequality', 'Triangles', null),
  ('right_triangles', 'Triangles', null),
  ('triangle_centers', 'Triangles', null),
  ('sine_cosine_tangent', 'Triangles', null),
  ('parts_of_a_circle', 'Circles', null),
  ('arcs_central_angles', 'Circles', null),
  ('inscribed_angles', 'Circles', null),
  ('circle_line_angles', 'Circles', null),
  ('circle_line_lengths', 'Circles', null)
) as new (name, section, short)
where trick.name = new.name and page.model_id = trick.id;
