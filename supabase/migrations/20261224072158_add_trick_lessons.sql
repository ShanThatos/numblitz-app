-- The explanations in their new form: formula, steps beside worked math, and
-- more examples. `page` stays until no website or app version reads it.
-- To undo: recreate tricks_view without lesson, then drop the column.

alter table public.trick_pages add column lesson jsonb;
comment on column public.trick_pages.lesson is 'The explanation. Its form is Lesson in lib/trickPage.ts of numblitz-app, and its source is in content/lessons there';
comment on column public.trick_pages.page is 'The explanation for website versions before lesson';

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
  pages.lesson
from public.mathgen_models as models
join public.trick_pages as pages on pages.model_id = models.id
where not models.hidden;
