-- Pages with one idea each: the new pages, still hidden. Their code is secret and was added first.
insert into public.trick_families (name, display_name, "order", tab) values
  ('powers', 'Powers and Roots', 8, 'concepts'),
  ('probability-strategies', 'Probability Strategies', 13, 'problems'),
  ('word-problems', 'Word Problems', 14, 'problems'),
  ('geometry-strategies', 'Geometry Strategies', 16, 'problems');
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select m.id, v.family, v.n, v.title, v.example, '{}', '{"idea": "", "sections": []}' from (values
  ('multiplying_by_99', 'times', 6, 'Multiplying by 99', '46 × 99'),
  ('geometric_sums', 'patterns', 9, 'Geometric Sums', '8 + 4 + 2 + …'),
  ('alternating_sums', 'patterns', 5, 'Alternating Sums', '1 − 2 + 3 − 4 + …'),
  ('proportions', 'fractions', 4, 'Proportions', 'x/12 = 35/20'),
  ('inequalities', 'algebra', 2, 'Inequalities', '3x + 5 < 26'),
  ('functions', 'algebra', 3, 'Functions', 'f(x) = 2x + 1'),
  ('point_moves', 'algebra', 7, 'Slides, Turns & Mirrors', 'Turn (4, 1) by 90°'),
  ('scientific_notation', 'powers', 1, 'Scientific Notation', '4.7 × 10⁴'),
  ('logarithms', 'powers', 3, 'Logarithms', 'log₂ 32 = 5'),
  ('clock_angles', 'shapes', 4, 'Clock Angles', 'Hands at 4:20'),
  ('triangle_inequality', 'shapes', 3, 'Triangle Inequality', 'Sides 5, 9 and ?'),
  ('probability', 'counting', 3, 'Probability', 'Two dice add to 9'),
  ('pigeonhole_principle', 'counting-strategies', 1, 'Pigeonhole Principle', 'Socks in the dark'),
  ('stars_and_bars', 'counting-strategies', 6, 'Stars and Bars', '6 cookies, 3 children'),
  ('climbing_stairs', 'counting-strategies', 2, 'Climbing Stairs', '6 stairs, 1 or 2 at a time'),
  ('pascals_triangle', 'counting-strategies', 5, 'Pascal’s Triangle', '1, 4, 6, 4, 1'),
  ('geometric_probability', 'probability-strategies', 2, 'Geometric Probability', 'A dart on a board'),
  ('expected_value', 'probability-strategies', 1, 'Expected Value', '10 points, 1/5 of the time'),
  ('age_problems', 'word-problems', 1, 'Age Problems', '3 times as old as Leo'),
  ('consecutive_numbers', 'word-problems', 0, 'Consecutive Numbers', '3 in a row add to 72'),
  ('two_speeds', 'word-problems', 2, 'Meeting & Catching Up', '340 miles at 40 and 45 mph'),
  ('working_together', 'word-problems', 3, 'Working Together', 'Hoses: 20 h and 30 h'),
  ('squares_from_sum', 'algebra-geometry-strategies', 2, 'Squares from a Sum', 'a + b = 12, ab = 35'),
  ('add_all_equations', 'algebra-geometry-strategies', 0, 'Add All the Equations', 'x + y, y + z and x + z'),
  ('vietas_formulas', 'algebra-geometry-strategies', 3, 'Vieta’s Formulas', 'x² − 7x + 5 = 0'),
  ('simons_factoring_trick', 'algebra-geometry-strategies', 5, 'Simon’s Factoring Trick', 'xy + x + y = 34'),
  ('chicken_mcnugget', 'algebra-geometry-strategies', 1, 'Chicken McNugget Theorem', 'Packs of 4 and 7'),
  ('shoelace_formula', 'geometry-strategies', 3, 'Shoelace Formula', '(1, 1), (5, 2), (3, 6)'),
  ('picks_theorem', 'geometry-strategies', 1, 'Pick’s Theorem', '7 dots inside, 10 on the border'),
  ('painted_cubes', 'geometry-strategies', 0, 'Painted Cubes', '5 along each edge')
) v (name, family, n, title, example) join public.mathgen_models m on m.name = v.name;
do $$ begin
  if (select count(*) from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name in ('multiplying_by_99', 'geometric_sums', 'alternating_sums', 'proportions', 'inequalities', 'functions', 'point_moves', 'scientific_notation', 'logarithms', 'clock_angles', 'triangle_inequality', 'probability', 'pigeonhole_principle', 'stars_and_bars', 'climbing_stairs', 'pascals_triangle', 'geometric_probability', 'expected_value', 'age_problems', 'consecutive_numbers', 'two_speeds', 'working_together', 'squares_from_sum', 'add_all_equations', 'vietas_formulas', 'simons_factoring_trick', 'chicken_mcnugget', 'shoelace_formula', 'picks_theorem', 'painted_cubes')) <> 30 then raise exception 'a page is missing'; end if;
end $$;
