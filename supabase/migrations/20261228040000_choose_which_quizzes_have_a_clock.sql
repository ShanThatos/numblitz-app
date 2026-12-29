-- Only some pages have a quiz with a clock (the owner's wish, December 28,
-- 2026): those where being fast is the point, as on number sense tests. All
-- others have a quiz without one. Apps from before this show the clock on every
-- page, because they don't ask for `timed`.
-- To undo: update public.trick_pages set timed = true;
alter table public.trick_pages add column timed boolean not null default false;

-- All mental math tricks, and the concepts that take one quick step or a fact
-- known by heart. The rest need reading, a drawing or work on paper.
update public.trick_pages as page
set timed = true
from public.mathgen_models as trick, public.trick_families as family
where trick.id = page.model_id
  and family.name = page.family
  and (family.tab = 'mental' or trick.name in (
    'fractions_decimals_percents',
    'repeating_decimals',
    'divisibility_rules',
    'greatest_common_divisor',
    'least_common_multiple',
    'remainders',
    'unit_conversions',
    'roman_numerals',
    'converting_between_bases',
    'special_base_conversions',
    'addition_subtraction_bases'
  ));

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
    select case when count(versions.elementary) > 0 then 'main' end
    from public.trick_versions versions
    where versions.trick = models.name
  ) as elementary,
  jsonb_build_object(
    'find', pages.lesson -> 'find',
    'tabs', (
      select jsonb_agg(jsonb_build_object(
        'label', section -> 'label',
        'find', section -> 'find',
        'problem', section -> 'problem'
      ) order by place)
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality as parts (section, place)
    )
  ) as topics,
  pages.lesson ->> 'inside' as inside,
  pages.timed
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
