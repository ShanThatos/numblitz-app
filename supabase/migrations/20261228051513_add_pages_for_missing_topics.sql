-- 25 pages for topics that real tests ask and NumBlitz didn't teach, among them circles, triangle
-- centers, sine and cosine, matrices and multiplying digit by digit. They stay hidden until the last
-- migration of the seven. Their code is secret and was added first.
-- To undo: hide the 25 names below, and put back what the tables private.before_topics_… have:
-- code, search rules, places on tests, pages, drawers and questions of competitions. Drop those
-- tables after January 31, 2027.
insert into public.trick_families (name, display_name, "order", tab) values
  ('decimals', 'Whole Numbers and Decimals', 6, 'concepts'),
  ('graphs', 'Graphs and Functions', 10, 'concepts'),
  ('triangles', 'Triangles', 13, 'concepts'),
  ('circles', 'Circles', 14, 'concepts');
update public.trick_families f set display_name = v.d, "order" = v.o from (values
  ('times', 'Multiplying & Dividing by X', 0),
  ('fractions', 'Fractions, Ratios and Percents', 7),
  ('factors', 'Factors and Primes', 8),
  ('algebra', 'Algebra', 9),
  ('powers', 'Powers and Roots', 11),
  ('shapes', 'Shapes and Measuring', 12),
  ('counting', 'Counting and Averages', 15),
  ('bases', 'Bases and Roman Numerals', 16),
  ('counting-strategies', 'Counting Strategies', 17),
  ('probability-strategies', 'Probability Strategies', 18),
  ('word-problems', 'Word Problems', 19),
  ('algebra-geometry-strategies', 'Algebra and Number Strategies', 20),
  ('geometry-strategies', 'Geometry Strategies', 21)
) v (n, d, o) where f.name = v.n;

-- `page` is an older form that nothing reads.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page, timed)
select m.id, v.f, 0, v.t, v.e, '{}', '{"idea": "", "sections": []}', v.c
from (values
  ('multiplying_by_37', 'times', 'Multiplying by 37', '24 × 37', true),
  ('dividing_by_11', 'times', 'Dividing by 11 & 111', '4587 ÷ 11', true),
  ('digit_by_digit', 'two-numbers', 'Multiplying Digit by Digit', '8453 × 15', true),
  ('fractions_close_to_1', 'fraction-shortcuts', 'Fractions Close to 1', '14 × {17/19}', true),
  ('look_alike_fractions', 'fraction-shortcuts', 'Subtracting Look-Alike Fractions', '{5/9} − {11/17}', true),
  ('place_value_rounding', 'decimals', 'Place Value & Rounding', '8362 ≈ 8400', true),
  ('multiply_divide_decimals', 'decimals', 'Multiplying & Dividing Decimals', '.4 × .07', false),
  ('counting_in_a_range', 'decimals', 'Counting Numbers in a Range', 'From 17 to 64', false),
  ('palindromes', 'decimals', 'Palindromes', '4884', false),
  ('multiply_divide_fractions', 'fractions', 'Multiplying & Dividing Fractions', '{4/9} × {3/8}', false),
  ('fractions_with_x', 'algebra', 'Fractions with x', '{4/x} + {5/x}', false),
  ('matrices', 'algebra', 'Matrices', 'Rows and columns', false),
  ('equation_of_a_circle', 'graphs', 'Equation of a Circle', 'x² + y² = 25', false),
  ('exponential_growth', 'graphs', 'Exponential Growth & Decay', 'Doubles every 4 hours', false),
  ('powers_of_i', 'powers', 'Powers of i', 'i⁴⁷ = −i', false),
  ('clock_times', 'shapes', 'Clock Times', '9:45 to 12:10', false),
  ('triangle_centers', 'triangles', 'Triangle Centers', 'Where medians meet', false),
  ('sine_cosine_tangent', 'triangles', 'Sine, Cosine & Tangent', 'sin A = {3/5}', false),
  ('parts_of_a_circle', 'circles', 'Parts of a Circle', 'A radius or a chord?', false),
  ('arcs_central_angles', 'circles', 'Arcs & Central Angles', 'An arc of 72°', false),
  ('inscribed_angles', 'circles', 'Inscribed Angles', 'Half of an arc of 84°', false),
  ('circle_line_angles', 'circles', 'Two Lines & a Circle: Angles', 'Arcs of 80° and 50°', false),
  ('circle_line_lengths', 'circles', 'Two Lines & a Circle: Lengths', '4 × 9 = 6 × 6', false),
  ('multiply_divide_bases', 'bases', 'Multiplication & Division with Bases', '23_5 × 4_5', true),
  ('whats_left', 'word-problems', 'What’s Left?', '{3/8} are gone, 25 are left', false)
) v (n, f, t, e, c) join public.mathgen_models m on m.name = v.n;

-- The order in every drawer that changes
update public.trick_pages page set family = v.f, "order" = x.o - 1
from (values
  ('times', 'multiplying_by_5 multiplying_by_11 dividing_by_11 multiplying_by_15 multiplying_by_25 multiplying_by_37 multiplying_by_50 multiplying_by_75 multiplying_by_99 multiplying_by_101 multiplying_by_125 multiplying_by_143'),
  ('two-numbers', 'double_and_half distributive_property digit_by_digit multiplying_two_numbers_ending_in_5 multiplying_same_tens_units_sum_to_10 multiplying_tens_sum_to_10_same_units multiplying_slightly_greater_than_100 multiplying_slightly_smaller_than_100 2_digit_multiplication_foil multiplying_one_smaller_one_greater_than_100'),
  ('fraction-shortcuts', 'comparing_fractions multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1 sum_of_reciprocals foil_multiplying_mixed_numbers_easy multiplying_fractions_same_number_numerator fractions_close_to_1 look_alike_fractions'),
  ('decimals', 'place_value_rounding multiply_divide_decimals counting_in_a_range palindromes'),
  ('fractions', 'fractions_decimals_percents adding_subtracting_fractions multiply_divide_fractions percent_of_number ratios_rates proportions repeating_decimals'),
  ('algebra', 'order_of_operations solving_for_x inequalities absolute_value two_equations factoring_expanding fractions_with_x quadratic_roots matrices'),
  ('graphs', 'functions slope_midpoint_distance point_moves exponential_growth equation_of_a_circle'),
  ('powers', 'exponent_rules scientific_notation simplifying_square_roots logarithms powers_of_i'),
  ('shapes', 'unit_conversions clock_times area_perimeter_volume angles_polygons clock_angles similar_shapes solids'),
  ('triangles', 'triangle_inequality right_triangles triangle_centers sine_cosine_tangent'),
  ('circles', 'parts_of_a_circle arcs_central_angles inscribed_angles circle_line_angles circle_line_lengths'),
  ('bases', 'roman_numerals converting_between_bases special_base_conversions addition_subtraction_bases multiply_divide_bases'),
  ('word-problems', 'whats_left consecutive_numbers age_problems two_speeds working_together')
) v (f, names), unnest(string_to_array(v.names, ' ')) with ordinality x (n, o)
join public.mathgen_models m on m.name = x.n
where page.model_id = m.id;
