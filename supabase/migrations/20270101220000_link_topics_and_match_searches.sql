-- For families who look for a topic on Google (the owner's wish, January 1, 2027).
--
--   related   three topics that belong to this one, by name. The page shows them at its end as links. Google
--             counted links only where the page shows them, so most topics had none. Each new topic needs three,
--             and should be named by at least one other.
--   searched  what follows the name in the browser's title, in words that families search for, such as "GCD,
--             GCF & How to Find It". Null: "Mental Math Trick" or "Explained Step by Step".
--
-- The view also gets the name and tab of each topic's drawer. Apps that don't know the three new columns of the
-- view ignore them. Nothing that was there changes.
-- To undo: make the view as in 20261228234738 (drop it first, then grant select to anon and authenticated), then
-- drop the two columns.
alter table public.trick_pages
  add column related text[] not null default '{}',
  add column searched text;

update public.trick_pages pages set searched = new.searched, related = new.related::text[]
from (values
  ('overlapping_groups', 'Overlapping Groups Problems', '{sets,least_common_multiple,pigeonhole_principle}'),
  ('place_value_rounding', 'How to Round Numbers', '{estimating_sums,adding_subtracting_decimals,scientific_notation}'),
  ('estimating_sums', 'Round and Add in Your Head', '{place_value_rounding,estimating_products,estimating_quotients}'),
  ('financial_terms', 'Income, Budget & Interest Words', '{budgets_balances,gross_net_income,simple_interest}'),
  ('multiplying_by_5', null, '{multiplying_by_25,multiplying_by_50,multiplying_by_15}'),
  ('whats_left', 'Fraction Word Problems', '{working_together,multiply_divide_fractions,percent_change}'),
  ('roman_numerals', 'Chart & How to Read Them', '{converting_between_bases,place_value_rounding,palindromes}'),
  ('chicken_mcnugget', 'Formula & Examples', '{simons_factoring_trick,relatively_prime,greatest_common_divisor}'),
  ('counting_in_a_range', 'How Many from One to Another?', '{consecutive_numbers,arithmetic_sequence_nth_term,palindromes}'),
  ('probability', 'Dice, Cards, Coins & Marbles', '{probability_strategies,counting_probability,geometric_probability}'),
  ('functions', 'Domain, Range & Inverses', '{quadratic_roots,slope_midpoint_distance,solving_for_x}'),
  ('consecutive_numbers', 'Sum & Product Problems', '{age_problems,sum_arithmetic_sequence,solving_for_x}'),
  ('divisibility_rules', 'Rules for 2 to 12', '{remainders,prime_numbers,divisors}'),
  ('dividing_by_11', null, '{multiplying_by_11,dividing_by_27_37,repeating_decimals}'),
  ('probability_strategies', 'Probability of at Least One', '{probability,expected_value,counting_probability}'),
  ('sum_1_to_n', 'Formula & Trick', '{sum_evens_2_to_n,sum_odds_1_to_n,sum_arithmetic_sequence}'),
  ('painted_cubes', 'How Many Sides Are Painted?', '{surface_area_volume,solids,picks_theorem}'),
  ('comparing_fractions', 'Which Is Larger?', '{simplifying_fractions,adding_subtracting_fractions,look_alike_fractions}'),
  ('squares', 'Chart & How to Memorize Them', '{cubes_higher_powers,squaring_ending_in_5,large_square_roots}'),
  ('solving_for_x', 'Equations & Word Problems', '{two_equations,inequalities,proportions}'),
  ('area_perimeter_volume', 'Formulas & Examples', '{surface_area_volume,right_triangles,similar_shapes}'),
  ('converting_between_bases', 'To and from Base 10', '{special_base_conversions,addition_subtraction_bases,roman_numerals}'),
  ('squaring_ending_in_5', 'Mental Math Trick for 35²', '{multiplying_same_tens_units_sum_to_10,multiplying_two_numbers_ending_in_5,squaring_40_to_50}'),
  ('sum_of_reciprocals', null, '{adding_subtracting_fractions,look_alike_fractions,working_together}'),
  ('estimating_products', null, '{estimating_quotients,estimating_sums,estimating_parts_of_100}'),
  ('simons_factoring_trick', 'SFFT with Examples', '{factoring_expanding,divisors,chicken_mcnugget}'),
  ('factorials', 'Divide, Add & Trailing Zeros', '{counting_probability,arrangements,divisors}'),
  ('expected_value', 'Formula & Examples', '{probability,averages,probability_strategies}'),
  ('dividing_by_27_37', null, '{multiplying_by_37,dividing_by_11,repeating_decimals}'),
  ('pigeonhole_principle', 'Sock Problems & More', '{probability_strategies,remainders,overlapping_groups}'),
  ('gross_net_income', 'Wages, Commission & Taxes', '{budgets_balances,financial_terms,percent_of_number}'),
  ('multiplying_by_11', 'Multiplication Trick', '{dividing_by_11,multiplying_by_101,multiplying_by_37}'),
  ('sum_evens_2_to_n', 'Formula & Trick', '{sum_odds_1_to_n,sum_1_to_n,sum_arithmetic_sequence}'),
  ('two_speeds', 'Meeting & Catching Up Problems', '{ratios_rates,working_together,unit_conversions}'),
  ('age_problems', 'How to Solve Them', '{solving_for_x,two_equations,consecutive_numbers}'),
  ('prime_numbers', 'List to 100 & How to Test', '{divisors,divisibility_rules,relatively_prime}'),
  ('two_equations', 'Elimination & Substitution', '{solving_for_x,add_all_equations,squares_from_sum}'),
  ('averages', 'Mean, Weighted & Missing Scores', '{median_quartiles_spread,consecutive_numbers,expected_value}'),
  ('slope_midpoint_distance', 'Formulas & Examples', '{point_moves,equation_of_a_circle,right_triangles}'),
  ('picks_theorem', 'Area by Counting Dots', '{shoelace_formula,area_perimeter_volume,triangle_area_formulas}'),
  ('surface_area_volume', 'Formulas & Examples', '{area_perimeter_volume,solids,painted_cubes}'),
  ('adding_subtracting_decimals', 'Line Up the Points', '{multiply_divide_decimals,place_value_rounding,adding_subtracting_fractions}'),
  ('estimating_quotients', null, '{estimating_products,estimating_percents,estimating_sums}'),
  ('point_moves', 'Translate, Reflect & Rotate', '{slope_midpoint_distance,similar_shapes,equation_of_a_circle}'),
  ('triangle_area_formulas', 'Triangle Area from 3 Sides', '{area_perimeter_volume,shoelace_formula,triangle_centers}'),
  ('counting_probability', 'Formulas & Examples', '{arrangements,factorials,pascals_triangle}'),
  ('squaring_40_to_50', null, '{squaring_50_to_60,squaring_ending_in_5,squares}'),
  ('multiplying_by_15', null, '{multiplying_by_5,multiplying_by_75,multiplying_by_25}'),
  ('sum_odds_1_to_n', 'Formula & Trick', '{sum_evens_2_to_n,sum_1_to_n,sum_squares_cubes_1_to_n}'),
  ('multiply_divide_decimals', 'Where the Point Goes', '{adding_subtracting_decimals,multiply_divide_fractions,scientific_notation}'),
  ('angles_polygons', 'Interior & Exterior Angles', '{triangle_inequality,clock_angles,area_perimeter_volume}'),
  ('geometric_probability', 'Lengths & Areas', '{probability,area_perimeter_volume,expected_value}'),
  ('working_together', 'How Long Together?', '{two_speeds,sum_of_reciprocals,whats_left}'),
  ('budgets_balances', 'Savings Goals & Net Worth', '{gross_net_income,profit_markup,financial_terms}'),
  ('climbing_stairs', 'Climbing Stairs & Coin Flips', '{fibonacci_sums,grid_paths,pascals_triangle}'),
  ('look_alike_fractions', null, '{comparing_fractions,adding_subtracting_fractions,sum_of_reciprocals}'),
  ('special_base_conversions', 'Binary & Octal Shortcuts', '{converting_between_bases,addition_subtraction_bases,exponent_rules}'),
  ('divisors', 'How Many Does a Number Have?', '{prime_numbers,greatest_common_divisor,perfect_numbers}'),
  ('inequalities', 'Solve & Graph on a Number Line', '{absolute_value,solving_for_x,triangle_inequality}'),
  ('add_all_equations', 'Add Them All', '{two_equations,solving_for_x,matrices}'),
  ('median_quartiles_spread', 'Mode, Range & Box Plots', '{averages,probability,expected_value}'),
  ('squaring_50_to_60', null, '{squaring_40_to_50,squaring_ending_in_5,squares}'),
  ('telescoping_infinite_sums', 'Sums That Cancel', '{geometric_sums,look_alike_fractions,endless_roots}'),
  ('shoelace_formula', 'Area from Coordinates', '{picks_theorem,triangle_area_formulas,slope_midpoint_distance}'),
  ('exponential_growth', 'Doubling Time & Half-Life', '{compound_interest,exponent_rules,geometric_sums}'),
  ('multiplying_by_25', null, '{multiplying_by_50,multiplying_by_75,multiplying_by_125}'),
  ('squares_from_sum', 'Sum & Product Problems', '{factoring_expanding,vietas_formulas,difference_of_squares}'),
  ('arrangements', 'Letters, Lines & Round Tables', '{counting_probability,factorials,stars_and_bars}'),
  ('absolute_value', 'Equations & Inequalities', '{inequalities,solving_for_x,slope_midpoint_distance}'),
  ('perfect_numbers', 'Meaning & Examples', '{divisors,prime_numbers,polygonal_numbers}'),
  ('addition_subtraction_bases', 'Carrying & Borrowing', '{multiply_divide_bases,converting_between_bases,special_base_conversions}'),
  ('discounts_tax_tips', 'Sale Price & Total', '{percent_of_number,percent_change,profit_markup}'),
  ('multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1', null, '{foil_multiplying_mixed_numbers_easy,multiplying_same_tens_units_sum_to_10,multiply_divide_fractions}'),
  ('sum_squares_cubes_1_to_n', 'Formulas', '{sum_1_to_n,adding_squares,polygonal_numbers}'),
  ('estimating_percents', null, '{percent_of_number,estimating_products,estimating_parts_of_100}'),
  ('clock_angles', 'Angle Between Clock Hands', '{clock_times,angles_polygons,arcs_central_angles}'),
  ('sets', 'Union, Intersection & Subsets', '{overlapping_groups,counting_probability,functions}'),
  ('order_of_operations', 'PEMDAS with Examples', '{solving_for_x,exponent_rules,distributive_property}'),
  ('grid_paths', 'How to Count Them', '{counting_probability,pascals_triangle,climbing_stairs}'),
  ('multiplying_by_37', null, '{dividing_by_27_37,multiplying_by_11,multiplying_by_143}'),
  ('similar_shapes', 'Scale Factor & Shadows', '{proportions,area_perimeter_volume,special_right_triangles}'),
  ('simplifying_fractions', 'Lowest Terms, Step by Step', '{greatest_common_divisor,comparing_fractions,multiply_divide_fractions}'),
  ('estimating_parts_of_100', 'Estimate with Fractions', '{fractions_decimals_percents,estimating_products,estimating_quotients}'),
  ('quadratic_roots', 'Factoring & Quadratic Formula', '{factoring_expanding,vietas_formulas,functions}'),
  ('cubes_higher_powers', 'Chart & How to Memorize Them', '{squares,sum_difference_of_cubes,exponent_rules}'),
  ('equation_of_a_circle', 'Find the Center & Radius', '{slope_midpoint_distance,parts_of_a_circle,quadratic_roots}'),
  ('foil_multiplying_mixed_numbers_easy', null, '{multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1,2_digit_multiplication_foil,multiply_divide_fractions}'),
  ('profit_markup', 'Formulas & Break Even', '{discounts_tax_tips,percent_change,budgets_balances}'),
  ('greatest_common_divisor', 'GCD, GCF & How to Find It', '{least_common_multiple,relatively_prime,simplifying_fractions}'),
  ('multiply_divide_bases', 'Step by Step', '{addition_subtraction_bases,converting_between_bases,special_base_conversions}'),
  ('sum_arithmetic_sequence', 'Sum Formula & Trick', '{arithmetic_sequence_nth_term,sum_1_to_n,averages}'),
  ('vietas_formulas', 'Sum & Product of Roots', '{quadratic_roots,squares_from_sum,factoring_expanding}'),
  ('estimating_powers', null, '{estimating_roots,exponent_rules,estimating_products}'),
  ('large_square_roots', 'Square Roots in Your Head', '{squares,estimating_roots,simplifying_square_roots}'),
  ('multiplying_by_50', null, '{multiplying_by_25,multiplying_by_5,double_and_half}'),
  ('multiplying_fractions_same_number_numerator', null, '{fractions_close_to_1,multiply_divide_fractions,multiplying_by_99}'),
  ('adding_subtracting_fractions', 'With Unlike Denominators', '{multiply_divide_fractions,least_common_multiple,simplifying_fractions}'),
  ('exponent_rules', 'Same Base & Different Bases', '{negative_fractional_exponents,scientific_notation,logarithms}'),
  ('binomial_theorem', 'Find One Term', '{pascals_triangle,counting_probability,factoring_expanding}'),
  ('geometric_sums', 'Sum Formula & Trick', '{telescoping_infinite_sums,sum_arithmetic_sequence,repeating_decimals}'),
  ('simple_interest', 'Formula & Examples', '{compound_interest,percent_of_number,financial_terms}'),
  ('solids', 'Euler’s Formula', '{surface_area_volume,painted_cubes,angles_polygons}'),
  ('least_common_multiple', 'LCM & How to Find It', '{greatest_common_divisor,adding_subtracting_fractions,remainders}'),
  ('pascals_triangle', 'Patterns & Row Sums', '{binomial_theorem,counting_probability,grid_paths}'),
  ('multiplying_by_75', null, '{multiplying_by_25,multiplying_by_15,multiplying_by_125}'),
  ('triangle_inequality', 'Find the Third Side', '{right_triangles,triangle_centers,inequalities}'),
  ('negative_fractional_exponents', 'Rules & Examples', '{exponent_rules,simplifying_square_roots,logarithms}'),
  ('multiply_divide_fractions', 'Step by Step', '{adding_subtracting_fractions,foil_multiplying_mixed_numbers_easy,simplifying_fractions}'),
  ('alternating_sums', null, '{sum_1_to_n,sum_arithmetic_sequence,telescoping_infinite_sums}'),
  ('stars_and_bars', 'Formula & Examples', '{counting_probability,arrangements,grid_paths}'),
  ('difference_of_squares', 'Mental Math Trick & Formula', '{midpoint_trick,adding_squares,factoring_expanding}'),
  ('endless_roots', 'How to Solve Them', '{quadratic_roots,simplifying_square_roots,telescoping_infinite_sums}'),
  ('compound_interest', 'Formula & Rule of 72', '{simple_interest,exponential_growth,percent_change}'),
  ('relatively_prime', 'What It Means & How to Check', '{greatest_common_divisor,divisors,prime_numbers}'),
  ('fractions_close_to_1', null, '{multiplying_fractions_same_number_numerator,multiplying_slightly_smaller_than_100,comparing_fractions}'),
  ('estimating_roots', 'Square & Cube Roots', '{large_square_roots,estimating_powers,simplifying_square_roots}'),
  ('scientific_notation', 'Steps & Examples', '{exponent_rules,place_value_rounding,multiply_divide_decimals}'),
  ('repeating_decimals', 'Step by Step', '{fractions_decimals_percents,geometric_sums,dividing_by_11}'),
  ('right_triangles', 'Formula & Common Triples', '{special_right_triangles,slope_midpoint_distance,triangle_inequality}'),
  ('multiplying_by_101', null, '{multiplying_by_10101,multiplying_by_99,multiplying_slightly_greater_than_100}'),
  ('fibonacci_sums', 'Trick & Examples', '{climbing_stairs,sum_arithmetic_sequence,alternating_sums}'),
  ('adding_squares', 'Mental Math Trick', '{difference_of_squares,squares,sum_squares_cubes_1_to_n}'),
  ('remainders', 'Last Digits & Large Powers', '{divisibility_rules,least_common_multiple,powers_of_i}'),
  ('estimating_pi_and_e', null, '{estimating_roots,estimating_powers,estimating_shapes}'),
  ('fractions_decimals_percents', 'Conversion Chart', '{percent_of_number,repeating_decimals,simplifying_fractions}'),
  ('arithmetic_sequence_nth_term', 'Formula & Examples', '{sum_arithmetic_sequence,counting_in_a_range,polygonal_numbers}'),
  ('sum_difference_of_cubes', 'Formula & Trick', '{difference_of_squares,cubes_higher_powers,factoring_expanding}'),
  ('special_right_triangles', '45-45-90 & 30-60-90', '{right_triangles,sine_cosine_tangent,simplifying_square_roots}'),
  ('simplifying_square_roots', 'Steps & Examples', '{large_square_roots,negative_fractional_exponents,special_right_triangles}'),
  ('multiplying_by_125', null, '{multiplying_by_25,multiplying_by_75,double_and_half}'),
  ('estimating_units', null, '{unit_conversions,estimating_shapes,estimating_products}'),
  ('palindromes', 'Numbers Read Both Ways', '{counting_in_a_range,place_value_rounding,divisibility_rules}'),
  ('multiplying_by_143', 'The 143 Math Trick', '{multiplying_by_37,multiplying_by_10101,multiplying_by_101}'),
  ('percent_of_number', 'Find the Part, Whole or Percent', '{percent_change,fractions_decimals_percents,discounts_tax_tips}'),
  ('triangle_centers', 'Centroid, Incenter & More', '{triangle_area_formulas,right_triangles,inscribed_angles}'),
  ('logarithms', 'Rules & Examples', '{exponent_rules,exponential_growth,negative_fractional_exponents}'),
  ('polygonal_numbers', 'Triangular, Square & More', '{arithmetic_sequence_nth_term,sum_1_to_n,perfect_numbers}'),
  ('estimating_shapes', null, '{area_perimeter_volume,estimating_pi_and_e,estimating_units}'),
  ('powers_of_i', 'Powers of i & Conjugates', '{quadratic_roots,remainders,factoring_expanding}'),
  ('percent_change', 'Percent Increase & Decrease', '{percent_of_number,discounts_tax_tips,compound_interest}'),
  ('multiplying_by_10101', null, '{multiplying_by_101,multiplying_by_143,multiplying_by_37}'),
  ('sine_cosine_tangent', 'SOH CAH TOA & More', '{special_right_triangles,right_triangles,similar_shapes}'),
  ('parts_of_a_circle', 'Chord, Secant, Tangent & Arc', '{arcs_central_angles,inscribed_angles,equation_of_a_circle}'),
  ('ratios_rates', 'Parts, Sharing & Unit Rates', '{proportions,two_speeds,unit_conversions}'),
  ('double_and_half', 'Multiply in Your Head', '{multiplying_by_5,midpoint_trick,distributive_property}'),
  ('factoring_expanding', 'FOIL & Special Products', '{quadratic_roots,difference_of_squares,polynomial_long_division}'),
  ('proportions', 'Cross Multiply, with Examples', '{ratios_rates,similar_shapes,percent_of_number}'),
  ('arcs_central_angles', 'Arc Length & Sector Area', '{inscribed_angles,parts_of_a_circle,clock_angles}'),
  ('polynomial_long_division', 'And Synthetic Division', '{factoring_expanding,fractions_with_x,vietas_formulas}'),
  ('distributive_property', 'Multiply in Your Head', '{double_and_half,2_digit_multiplication_foil,order_of_operations}'),
  ('unit_conversions', 'Length, Volume & Temperature', '{ratios_rates,estimating_units,clock_times}'),
  ('fractions_with_x', 'Simplify, Add & Multiply', '{factoring_expanding,polynomial_long_division,adding_subtracting_fractions}'),
  ('digit_by_digit', 'Multiply in Your Head', '{2_digit_multiplication_foil,3_digit_multiplication,distributive_property}'),
  ('inscribed_angles', 'Theorem & Examples', '{arcs_central_angles,circle_line_angles,parts_of_a_circle}'),
  ('matrices', 'Add, Multiply & Determinant', '{two_equations,shoelace_formula,add_all_equations}'),
  ('2_digit_multiplication_foil', 'Multiply in Your Head', '{3_digit_multiplication,digit_by_digit,multiplying_same_tens_units_sum_to_10}'),
  ('circle_line_angles', 'Formulas & Examples', '{inscribed_angles,circle_line_lengths,arcs_central_angles}'),
  ('clock_times', 'Time Between Two Times', '{clock_angles,unit_conversions,two_speeds}'),
  ('circle_line_lengths', 'Chords, Secants & Tangents', '{circle_line_angles,parts_of_a_circle,similar_shapes}'),
  ('3_digit_multiplication', 'Multiply in Your Head', '{2_digit_multiplication_foil,digit_by_digit,multiplying_slightly_greater_than_100}'),
  ('midpoint_trick', 'Mental Math for 47 × 53', '{difference_of_squares,double_and_half,multiplying_two_numbers_ending_in_5}'),
  ('multiplying_two_numbers_ending_in_5', 'Mental Math Trick', '{squaring_ending_in_5,midpoint_trick,multiplying_same_tens_units_sum_to_10}'),
  ('multiplying_same_tens_units_sum_to_10', null, '{multiplying_tens_sum_to_10_same_units,squaring_ending_in_5,multiplying_two_numbers_ending_in_5}'),
  ('multiplying_tens_sum_to_10_same_units', null, '{multiplying_same_tens_units_sum_to_10,2_digit_multiplication_foil,multiplying_two_numbers_ending_in_5}'),
  ('multiplying_by_99', null, '{multiplying_by_101,multiplying_slightly_smaller_than_100,multiplying_fractions_same_number_numerator}'),
  ('multiplying_slightly_greater_than_100', null, '{multiplying_slightly_smaller_than_100,multiplying_one_smaller_one_greater_than_100,multiplying_by_101}'),
  ('multiplying_slightly_smaller_than_100', null, '{multiplying_slightly_greater_than_100,multiplying_one_smaller_one_greater_than_100,multiplying_by_99}'),
  ('multiplying_one_smaller_one_greater_than_100', null, '{multiplying_slightly_smaller_than_100,multiplying_slightly_greater_than_100,midpoint_trick}')
) as new (name, searched, related)
join public.mathgen_models models on models.name = new.name
where pages.model_id = models.id;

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
    select case when pages.in_elementary or count(versions.elementary) > 0 then 'main' end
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
  pages.short,
  -- False for all while the lock is off.
  pages.for_members and (select topics_locked from private.membership_switch) as for_members,
  pages.searched,
  -- Hidden topics are left out.
  (
    select jsonb_agg(jsonb_build_object(
      'name', others.name, 'category_name', others.category_name, 'title', other_pages.title
    ) order by array_position(pages.related, others.name::text))
    from public.mathgen_models others
    join public.trick_pages other_pages on other_pages.model_id = others.id
    where others.name = any (pages.related) and not others.hidden
  ) as related,
  (
    select jsonb_build_object('title', families.display_name, 'tab', families.tab)
    from public.trick_families families
    where families.name = pages.family
  ) as drawer
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden
  and (
    models.format <> 'estimate'
    or coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-client-info', '') not like '%react-native%'
    or nullif(current_setting('request.headers', true), '')::json ->> 'x-numblitz-estimates' is not null
  );
