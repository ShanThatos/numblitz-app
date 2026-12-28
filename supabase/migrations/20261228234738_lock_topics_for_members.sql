-- Practice and quizzes of the harder topics are for members (the owner's wish, December 28, 2026). Every
-- explanation stays open to everyone, also for search engines, and so do the solutions to a student's
-- own questions of a competition. The function `problems` in numblitz-server refuses everyone else. The
-- owner chose to offer no sample.
--
-- The lock is OFF here, so that the server and the website can be released first. To turn it on, or off
-- again:
--   update private.membership_switch set topics_locked = true;
-- The website and the server follow within a minute. iPhone apps stay open until they sell the
-- membership themselves (Apple's rule 3.1.1).
--
-- Deciding for a new page: it is harder if elementary tests never ask it, and tests of middle school
-- ask it only from about question 40 of 80 (number sense) or 20 of 50 (general math).
--
-- To undo: put back the view from `add_financial_math`, then drop the two columns.

alter table private.membership_switch add column topics_locked boolean not null default false;
alter table public.trick_pages add column for_members boolean not null default false;

update public.trick_pages pages set for_members = true
from public.mathgen_models models
where models.id = pages.model_id and models.name in (
  -- Mental math
  '3_digit_multiplication', 'look_alike_fractions', 'sum_squares_cubes_1_to_n', 'geometric_sums',
  'estimating_parts_of_100', 'estimating_pi_and_e', 'estimating_shapes',
  -- Concepts
  'quadratic_roots', 'negative_fractional_exponents', 'logarithms', 'powers_of_i',
  'factoring_expanding', 'fractions_with_x', 'polynomial_long_division', 'matrices',
  'exponential_growth', 'equation_of_a_circle',
  'sine_cosine_tangent', 'inscribed_angles', 'circle_line_angles', 'circle_line_lengths',
  'addition_subtraction_bases', 'multiply_divide_bases',
  -- Problem solving
  'telescoping_infinite_sums', 'chicken_mcnugget', 'simons_factoring_trick',
  'add_all_equations', 'vietas_formulas', 'binomial_theorem', 'endless_roots',
  'painted_cubes', 'picks_theorem', 'triangle_area_formulas', 'shoelace_formula',
  'climbing_stairs', 'pascals_triangle', 'stars_and_bars',
  'probability_strategies', 'geometric_probability'
);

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
  pages.for_members and (select topics_locked from private.membership_switch) as for_members
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden
  and (
    models.format <> 'estimate'
    or coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'x-client-info', '') not like '%react-native%'
    or nullif(current_setting('request.headers', true), '')::json ->> 'x-numblitz-estimates' is not null
  );
