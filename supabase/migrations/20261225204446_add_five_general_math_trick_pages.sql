-- Pages for five new tricks. They were added hidden first, and their code is not here because it is secret.

-- Make room for the two that go in the middle of their drawer.
update public.trick_pages set "order" = "order" + 1 where family = 'algebra' and "order" >= 2;
update public.trick_pages set "order" = "order" + 1 where family = 'squares' and "order" >= 3;

-- `page` is an older form that nothing reads. The explanation, `lesson`, is in the next migration.
insert into public.trick_pages (model_id, family, "order", title, example, page)
select models.id, new.family, new."order", new.title, new.example, '{"idea": "", "sections": []}'
from (values
  ('ratios_rates', 'fractions', 9, 'Ratios & Rates', '40 in the ratio 3:5'),
  ('two_equations', 'algebra', 2, 'Two Equations at Once', 'x + y = 9, x − y = 5'),
  ('factoring_expanding', 'algebra', 5, 'Factoring & Expanding', '(x + 3)(x − 5)'),
  ('simplifying_square_roots', 'squares', 3, 'Simplifying Square Roots', '√72 = 6√2'),
  ('median_quartiles_spread', 'counting', 3, 'Median, Quartiles & Spread', 'Median of 9, 4, 7')
) as new (name, family, "order", title, example)
join public.mathgen_models as models on models.name = new.name;
