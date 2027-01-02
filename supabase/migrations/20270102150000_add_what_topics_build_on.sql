-- To undo: make the view as in 20270102134500, then drop the column.
alter table public.trick_pages add column builds_on jsonb not null default '[]';

update public.trick_pages pages set builds_on = new.builds_on::jsonb
from (values
  ('multiplying_by_37', '[{"topic": "multiplying_by_11", "part": 2, "as": "Multiplying by 111"}]'),
  ('dividing_by_11', '[{"topic": "multiplying_by_11", "as": "Multiplying by 11 & 111"}]'),
  ('adding_squares', '[{"topic": "squares"}, {"topic": "multiplying_by_101"}]'),
  ('midpoint_trick', '[{"topic": "squares"}]'),
  ('large_square_roots', '[{"topic": "squaring_ending_in_5"}, {"topic": "cubes_higher_powers"}]'),
  ('cubes_higher_powers', '[{"topic": "squares"}]'),
  ('3_digit_multiplication', '[{"topic": "2_digit_multiplication_foil"}]'),
  ('foil_multiplying_mixed_numbers_easy', '[{"topic": "2_digit_multiplication_foil"}, {"topic": "multiply_divide_fractions", "part": 2, "as": "Multiplying Fractions"}]'),
  ('adding_subtracting_fractions', '[{"topic": "least_common_multiple"}, {"topic": "simplifying_fractions"}]'),
  ('simplifying_fractions', '[{"topic": "greatest_common_divisor"}]'),
  ('multiply_divide_fractions', '[{"topic": "simplifying_fractions"}]'),
  ('least_common_multiple', '[{"topic": "greatest_common_divisor"}]'),
  ('greatest_common_divisor', '[{"topic": "divisors"}]'),
  ('divisors', '[{"topic": "prime_numbers"}]'),
  ('prime_numbers', '[{"topic": "divisibility_rules"}]'),
  ('relatively_prime', '[{"topic": "divisors", "part": 2, "as": "Prime Factorization"}]'),
  ('perfect_numbers', '[{"topic": "divisors", "part": 4, "as": "Sum of Divisors"}]'),
  ('repeating_decimals', '[{"topic": "simplifying_fractions"}]'),
  ('percent_of_number', '[{"topic": "fractions_decimals_percents"}]'),
  ('percent_change', '[{"topic": "percent_of_number", "part": 5, "as": "Finding the Percent"}]'),
  ('discounts_tax_tips', '[{"topic": "percent_of_number"}]'),
  ('profit_markup', '[{"topic": "percent_of_number"}]'),
  ('gross_net_income', '[{"topic": "percent_of_number"}]'),
  ('budgets_balances', '[{"topic": "percent_of_number"}]'),
  ('simple_interest', '[{"topic": "percent_of_number"}]'),
  ('compound_interest', '[{"topic": "simple_interest"}]'),
  ('exponential_growth', '[{"topic": "percent_change"}]'),
  ('whats_left', '[{"topic": "multiply_divide_fractions", "part": 2, "as": "Multiplying Fractions"}]'),
  ('working_together', '[{"topic": "adding_subtracting_fractions", "part": 2, "as": "Adding Fractions"}]'),
  ('proportions', '[{"topic": "simplifying_fractions"}]'),
  ('similar_shapes', '[{"topic": "proportions"}]'),
  ('scientific_notation', '[{"topic": "exponent_rules"}]'),
  ('negative_fractional_exponents', '[{"topic": "exponent_rules"}]'),
  ('logarithms', '[{"topic": "exponent_rules"}]'),
  ('simplifying_square_roots', '[{"topic": "squares"}]'),
  ('quadratic_roots', '[{"topic": "factoring_expanding", "part": 3, "as": "Factoring"}, {"topic": "simplifying_square_roots"}]'),
  ('vietas_formulas', '[{"topic": "quadratic_roots"}]'),
  ('fractions_with_x', '[{"topic": "factoring_expanding", "part": 3, "as": "Factoring"}]'),
  ('simons_factoring_trick', '[{"topic": "factoring_expanding", "part": 3, "as": "Factoring"}, {"topic": "divisors"}]'),
  ('squares_from_sum', '[{"topic": "factoring_expanding", "part": 4, "as": "Special Products"}]'),
  ('equation_of_a_circle', '[{"topic": "quadratic_roots", "part": 3, "as": "Completing the Square"}]'),
  ('endless_roots', '[{"topic": "quadratic_roots"}]'),
  ('binomial_theorem', '[{"topic": "pascals_triangle"}, {"topic": "counting_probability", "part": 3, "as": "Combinations"}]'),
  ('counting_probability', '[{"topic": "factorials"}]'),
  ('arrangements', '[{"topic": "factorials"}]'),
  ('stars_and_bars', '[{"topic": "counting_probability", "part": 3, "as": "Combinations"}]'),
  ('grid_paths', '[{"topic": "counting_probability", "part": 3, "as": "Combinations"}]'),
  ('probability_strategies', '[{"topic": "probability"}]'),
  ('expected_value', '[{"topic": "probability"}]'),
  ('geometric_probability', '[{"topic": "probability"}, {"topic": "area_perimeter_volume"}]'),
  ('overlapping_groups', '[{"topic": "least_common_multiple"}]'),
  ('inequalities', '[{"topic": "solving_for_x"}, {"topic": "counting_in_a_range"}]'),
  ('absolute_value', '[{"topic": "inequalities"}]'),
  ('triangle_inequality', '[{"topic": "counting_in_a_range"}]'),
  ('functions', '[{"topic": "solving_for_x"}]'),
  ('consecutive_numbers', '[{"topic": "solving_for_x"}]'),
  ('age_problems', '[{"topic": "solving_for_x"}]'),
  ('two_speeds', '[{"topic": "solving_for_x"}]'),
  ('two_equations', '[{"topic": "solving_for_x"}]'),
  ('add_all_equations', '[{"topic": "two_equations"}]'),
  ('sum_arithmetic_sequence', '[{"topic": "counting_in_a_range"}]'),
  ('sum_squares_cubes_1_to_n', '[{"topic": "sum_1_to_n"}]'),
  ('addition_subtraction_bases', '[{"topic": "converting_between_bases"}]'),
  ('multiply_divide_bases', '[{"topic": "addition_subtraction_bases"}]'),
  ('special_base_conversions', '[{"topic": "converting_between_bases"}]'),
  ('right_triangles', '[{"topic": "squares"}]'),
  ('special_right_triangles', '[{"topic": "right_triangles"}, {"topic": "simplifying_square_roots"}]'),
  ('sine_cosine_tangent', '[{"topic": "special_right_triangles"}]'),
  ('slope_midpoint_distance', '[{"topic": "right_triangles"}]'),
  ('parts_of_a_circle', '[{"topic": "right_triangles"}]'),
  ('circle_line_lengths', '[{"topic": "parts_of_a_circle"}]'),
  ('arcs_central_angles', '[{"topic": "area_perimeter_volume", "part": 4, "as": "Area & Circumference of a Circle"}]'),
  ('inscribed_angles', '[{"topic": "arcs_central_angles"}]'),
  ('circle_line_angles', '[{"topic": "arcs_central_angles"}]'),
  ('surface_area_volume', '[{"topic": "area_perimeter_volume"}]'),
  ('triangle_area_formulas', '[{"topic": "simplifying_square_roots"}]'),
  ('median_quartiles_spread', '[{"topic": "averages"}]'),
  ('estimating_roots', '[{"topic": "squares"}]')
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
      'name', others.name, 'category_name', others.category_name,
      'title', coalesce(links.link ->> 'as', other_pages.title), 'part', links.link -> 'part'
    ) order by links.place)
    from jsonb_array_elements(pages.builds_on) with ordinality links (link, place)
    join public.mathgen_models others on others.name = links.link ->> 'topic'
    join public.trick_pages other_pages on other_pages.model_id = others.id
    where not others.hidden
  ) as builds_on
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
