-- Whether elementary tests ask a trick, for the Elementary and Middle school
-- switch on the list of tricks. "main" if they ask it in their first 40
-- questions, "harder" if only later, and null if only middle school asks it.
-- The places themselves stay private, in trick_versions.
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
    select case when min(versions.elementary[1]) <= 40 then 'main'
                when min(versions.elementary[1]) > 40 then 'harder' end
    from public.trick_versions versions
    where versions.trick = models.name
  ) as elementary
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
