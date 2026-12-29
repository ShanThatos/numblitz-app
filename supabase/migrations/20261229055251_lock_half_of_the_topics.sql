-- About half of all topics have practice and quizzes for members (the owner's wish, December 29, 2026):
-- 43 more, so 82 of 164. Every explanation stays open. How the lock works: `lock_topics_for_members`.
--
-- These are the next hardest ones: tests of middle school ask them latest on average, and elementary
-- tests late or never. Everyday basics and the best-known tricks stay free, and so do some topics in
-- every tab.
--
-- To undo: the same update with `for_members = false`.

update public.trick_pages pages set for_members = true
from public.mathgen_models models
where models.id = pages.model_id and models.name in (
  -- Mental math
  'multiplying_by_37', 'multiplying_by_143', 'multiplying_one_smaller_one_greater_than_100',
  'large_square_roots', 'adding_squares',
  'multiplying_mixed_numbers_same_whole_numbers_fractions_add_to_1',
  'foil_multiplying_mixed_numbers_easy', 'multiplying_fractions_same_number_numerator',
  'fractions_close_to_1', 'sum_of_reciprocals',
  'sum_evens_2_to_n', 'sum_odds_1_to_n', 'fibonacci_sums', 'arithmetic_sequence_nth_term',
  'polygonal_numbers', 'estimating_powers', 'estimating_roots',
  -- Concepts
  'repeating_decimals', 'compound_interest', 'perfect_numbers', 'relatively_prime',
  'inequalities', 'absolute_value', 'exponent_rules', 'scientific_notation',
  'simplifying_square_roots', 'functions', 'slope_midpoint_distance', 'point_moves',
  'clock_angles', 'similar_shapes', 'triangle_inequality', 'right_triangles',
  'special_right_triangles', 'triangle_centers', 'arcs_central_angles',
  'converting_between_bases', 'special_base_conversions',
  -- Problem solving
  'working_together', 'squares_from_sum', 'arrangements', 'grid_paths', 'expected_value'
);
