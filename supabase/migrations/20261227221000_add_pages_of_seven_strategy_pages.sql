-- Pages for seven new tricks. They were added hidden first, and their code is not here because it is secret.

-- Overlapping Groups
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'counting-strategies', 1, 'Overlapping Groups', 'Soccer, piano or both', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new where new.name = 'overlapping_groups';

-- Arrangements & Stars and Bars
update public.trick_pages set "order" = "order" + 1 where family = 'counting-strategies' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'overlapping_groups' and page.family = 'counting-strategies'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'counting-strategies', before."order" + 1, 'Arrangements & Stars and Bars', 'Orders of BANANA', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'arrangements' and m.name = 'overlapping_groups' and before.family = 'counting-strategies';

-- Paths on a Grid & Pascal’s Triangle
update public.trick_pages set "order" = "order" + 1 where family = 'counting-strategies' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'arrangements' and page.family = 'counting-strategies'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'counting-strategies', before."order" + 1, 'Paths on a Grid & Pascal’s Triangle', 'Paths 4 right, 3 up', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'grid_paths' and m.name = 'arrangements' and before.family = 'counting-strategies';

-- Probability Strategies
update public.trick_pages set "order" = "order" + 1 where family = 'counting-strategies' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'grid_paths' and page.family = 'counting-strategies'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'counting-strategies', before."order" + 1, 'Probability Strategies', 'At least one 6', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'probability_strategies' and m.name = 'grid_paths' and before.family = 'counting-strategies';

-- Endless Roots & Fractions
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'algebra-geometry-strategies', 1, 'Endless Roots & Fractions', '√(6 + √(6 + …))', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new where new.name = 'endless_roots';

-- Heron, Shoelace & Pick
update public.trick_pages set "order" = "order" + 1 where family = 'algebra-geometry-strategies' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'endless_roots' and page.family = 'algebra-geometry-strategies'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'algebra-geometry-strategies', before."order" + 1, 'Heron, Shoelace & Pick', 'Sides 13, 14, 15', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'triangle_area_formulas' and m.name = 'endless_roots' and before.family = 'algebra-geometry-strategies';

-- Similar Shapes & Scale
update public.trick_pages set "order" = "order" + 1 where family = 'shapes' and "order" > (
  select page."order" from public.trick_pages page join public.mathgen_models m on m.id = page.model_id where m.name = 'angles_polygons' and page.family = 'shapes'
);
-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, typing, page)
select new.id, 'shapes', before."order" + 1, 'Similar Shapes & Scale', 'Shadow of a tree', '{}', '{"idea": "", "sections": []}'
from public.mathgen_models new, public.trick_pages before join public.mathgen_models m on m.id = before.model_id
where new.name = 'similar_shapes' and m.name = 'angles_polygons' and before.family = 'shapes';

-- It has a tab for 99 now.
update public.trick_pages set title = 'Multiplying by 101 & 99'
where model_id = (select id from public.mathgen_models where name = 'multiplying_by_101');

do $$ begin
  if (select count(*) from public.trick_pages page join public.mathgen_models m on m.id = page.model_id
      where m.name in ('overlapping_groups', 'arrangements', 'grid_paths', 'probability_strategies', 'endless_roots', 'triangle_area_formulas', 'similar_shapes')) <> 7 then raise exception 'a page is missing'; end if;
end $$;
