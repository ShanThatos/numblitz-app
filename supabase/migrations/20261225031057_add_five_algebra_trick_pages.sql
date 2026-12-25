-- Pages for five new tricks. They were added hidden first, and their code is not here because it is secret.

-- A drawer for algebra, before Number patterns.
update public.trick_families set "order" = "order" + 1 where "order" >= 6;
insert into public.trick_families (name, display_name, "order") values ('algebra', 'Algebra and graphs', 6);

-- Right triangles go beside area, which uses their legs.
update public.trick_pages set "order" = "order" + 1 where family = 'shapes' and "order" >= 1;

-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, page)
select models.id, new.family, new."order", new.title, new.example, '{"idea": "", "sections": []}'
from (values
  ('right_triangles', 'shapes', 1, 'Right Triangles', 'Legs 9 and 12'),
  ('order_of_operations', 'algebra', 0, 'Order of Operations', '6 + 81 ÷ 9 × 3'),
  ('solving_for_x', 'algebra', 1, 'Solving for x', 'x + 7 = 31'),
  ('slope_midpoint_distance', 'algebra', 2, 'Slope, Midpoint & Distance', '(1, 2) to (4, 11)'),
  ('quadratic_roots', 'algebra', 3, 'Roots of a Quadratic', 'x^2 + x − 6 = 0')
) as new (name, family, "order", title, example)
join public.mathgen_models as models on models.name = new.name;
