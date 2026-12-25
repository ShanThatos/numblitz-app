-- Pages for five new tricks. They were added hidden first, and their code is not here because it is secret.

-- A drawer for counting, before Bases and Roman numerals.
update public.trick_families set "order" = "order" + 1 where "order" >= 8;
insert into public.trick_families (name, display_name, "order") values ('counting', 'Counting and averages', 8);

-- Angles go after right triangles, and unit conversions stay last.
update public.trick_pages set "order" = "order" + 1 where family = 'shapes' and "order" >= 2;

-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, page)
select models.id, new.family, new."order", new.title, new.example, '{"idea": "", "sections": []}'
from (values
  ('factorials', 'counting', 0, 'Factorials', '7! ÷ 5!'),
  ('counting_probability', 'counting', 1, 'Counting & Probability', 'Choose 3 of 8'),
  ('averages', 'counting', 2, 'Averages', 'Mean of 3, 4, 8'),
  ('angles_polygons', 'shapes', 2, 'Angles & Polygons', 'Angles of an octagon'),
  ('telescoping_infinite_sums', 'patterns', 7, 'Telescoping & Infinite Sums', '8 + 4 + 2 + …')
) as new (name, family, "order", title, example)
join public.mathgen_models as models on models.name = new.name;
