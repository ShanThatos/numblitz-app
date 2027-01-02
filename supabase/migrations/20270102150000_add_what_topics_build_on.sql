-- To undo: make the view as in 20270102134500, then drop the column.
alter table public.trick_pages add column builds_on text[] not null default '{}';

update public.trick_pages pages set builds_on = new.builds_on::text[]
from (values
  ('multiplying_by_37', '{multiplying_by_11}'),
  ('dividing_by_11', '{multiplying_by_11}'),
  ('adding_squares', '{squares,multiplying_by_101}'),
  ('midpoint_trick', '{squares}'),
  ('large_square_roots', '{squaring_ending_in_5,cubes_higher_powers}'),
  ('cubes_higher_powers', '{squares}'),
  ('3_digit_multiplication', '{2_digit_multiplication_foil}'),
  ('foil_multiplying_mixed_numbers_easy', '{2_digit_multiplication_foil,multiply_divide_fractions}'),
  ('adding_subtracting_fractions', '{least_common_multiple,simplifying_fractions}'),
  ('simplifying_fractions', '{greatest_common_divisor}'),
  ('multiply_divide_fractions', '{simplifying_fractions}'),
  ('least_common_multiple', '{greatest_common_divisor}'),
  ('greatest_common_divisor', '{divisors}'),
  ('divisors', '{prime_numbers}'),
  ('prime_numbers', '{divisibility_rules}'),
  ('relatively_prime', '{divisors}'),
  ('perfect_numbers', '{divisors}'),
  ('repeating_decimals', '{simplifying_fractions}'),
  ('percent_of_number', '{fractions_decimals_percents}'),
  ('percent_change', '{percent_of_number}'),
  ('discounts_tax_tips', '{percent_of_number}'),
  ('profit_markup', '{percent_of_number}'),
  ('gross_net_income', '{percent_of_number}'),
  ('budgets_balances', '{percent_of_number}'),
  ('simple_interest', '{percent_of_number}'),
  ('compound_interest', '{simple_interest}'),
  ('exponential_growth', '{percent_change}'),
  ('whats_left', '{multiply_divide_fractions}'),
  ('working_together', '{adding_subtracting_fractions}'),
  ('proportions', '{simplifying_fractions}'),
  ('similar_shapes', '{proportions}'),
  ('scientific_notation', '{exponent_rules}'),
  ('negative_fractional_exponents', '{exponent_rules}'),
  ('logarithms', '{exponent_rules}'),
  ('simplifying_square_roots', '{squares}'),
  ('quadratic_roots', '{factoring_expanding,simplifying_square_roots}'),
  ('vietas_formulas', '{quadratic_roots}'),
  ('fractions_with_x', '{factoring_expanding}'),
  ('simons_factoring_trick', '{factoring_expanding,divisors}'),
  ('squares_from_sum', '{factoring_expanding}'),
  ('equation_of_a_circle', '{quadratic_roots}'),
  ('endless_roots', '{quadratic_roots}'),
  ('binomial_theorem', '{pascals_triangle,counting_probability}'),
  ('counting_probability', '{factorials}'),
  ('arrangements', '{factorials}'),
  ('stars_and_bars', '{counting_probability}'),
  ('grid_paths', '{counting_probability}'),
  ('probability_strategies', '{probability}'),
  ('expected_value', '{probability}'),
  ('geometric_probability', '{probability,area_perimeter_volume}'),
  ('overlapping_groups', '{least_common_multiple}'),
  ('inequalities', '{solving_for_x,counting_in_a_range}'),
  ('absolute_value', '{inequalities}'),
  ('triangle_inequality', '{counting_in_a_range}'),
  ('functions', '{solving_for_x}'),
  ('consecutive_numbers', '{solving_for_x}'),
  ('age_problems', '{solving_for_x}'),
  ('two_speeds', '{solving_for_x}'),
  ('two_equations', '{solving_for_x}'),
  ('add_all_equations', '{two_equations}'),
  ('sum_arithmetic_sequence', '{counting_in_a_range}'),
  ('sum_squares_cubes_1_to_n', '{sum_1_to_n}'),
  ('addition_subtraction_bases', '{converting_between_bases}'),
  ('multiply_divide_bases', '{addition_subtraction_bases}'),
  ('special_base_conversions', '{converting_between_bases}'),
  ('right_triangles', '{squares}'),
  ('special_right_triangles', '{right_triangles,simplifying_square_roots}'),
  ('sine_cosine_tangent', '{special_right_triangles}'),
  ('slope_midpoint_distance', '{right_triangles}'),
  ('parts_of_a_circle', '{right_triangles}'),
  ('circle_line_lengths', '{parts_of_a_circle}'),
  ('arcs_central_angles', '{area_perimeter_volume}'),
  ('inscribed_angles', '{arcs_central_angles}'),
  ('circle_line_angles', '{arcs_central_angles}'),
  ('surface_area_volume', '{area_perimeter_volume}'),
  ('triangle_area_formulas', '{simplifying_square_roots}'),
  ('median_quartiles_spread', '{averages}'),
  ('estimating_roots', '{squares}')
) as new (name, builds_on)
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
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality parts (section, place)
    )
  ) as topics,
  pages.lesson ->> 'inside' as inside,
  pages.timed,
  pages.section,
  pages.short,
  pages.for_members and (select topics_locked from private.membership_switch) as for_members,
  pages.searched,
  (
    select jsonb_agg(jsonb_build_object(
      'name', others.name, 'category_name', others.category_name, 'title', other_pages.title
    ) order by array_position(pages.related, others.name))
    from public.mathgen_models others
    join public.trick_pages other_pages on other_pages.model_id = others.id
    where others.name = any (pages.related) and not others.hidden
  ) as related,
  (
    select jsonb_build_object('title', families.display_name, 'tab', families.tab)
    from public.trick_families families
    where families.name = pages.family
  ) as drawer,
  (
    select jsonb_agg(jsonb_build_object(
      'name', others.name, 'category_name', others.category_name, 'title', other_pages.title
    ) order by array_position(pages.builds_on, others.name))
    from public.mathgen_models others
    join public.trick_pages other_pages on other_pages.model_id = others.id
    where others.name = any (pages.builds_on) and not others.hidden
  ) as builds_on
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
