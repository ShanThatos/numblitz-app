-- Titles have capitals on each word (the owner's wish, December 29, 2026): "What Is a Root?", not
-- "What is a root?". Only capitals change. The rule is
-- the one of `scripts/title-case.js`, which `scripts/lessons.js` checks the explanations with.
--
-- To undo: private.before_capitals_trick_pages has the titles from before.

create table private.before_capitals_trick_pages as
  select model_id, title, section, short, lesson from public.trick_pages;
alter table private.before_capitals_trick_pages enable row level security;

-- The tabs, headings and tables of the explanations. Older iPhone apps read a heading between stars.
create function pg_temp.title_case(title text) returns text language plpgsql as $$
declare
  small constant text[] := string_to_array('a an and as at but by for from in into nor of on or per than the to vs with', ' ');
  -- Math counts as one word, spaces and all.
  words text[] := array(select word[1] from regexp_matches(title, '((?:\$[^$]*\$|[^\s$])+|\s+)', 'g') as word);
  parts text[];
  bare text;
  starts boolean;
  ends boolean;
begin
  for i in 1 .. cardinality(words) loop
    bare := regexp_replace(words[i], '[^[:alnum:]]', '', 'g');
    continue when words[i] ~ '\$|^[ap]\.m\.|^\s' or bare ~ '^[b-z]$';
    starts := i = 1 or words[i - 2] ~ '[:?!]$';
    ends := i = cardinality(words) or words[i] ~ ',$';
    continue when bare = any (small) and not starts and not ends;
    parts := string_to_array(words[i], '-');
    for j in 1 .. cardinality(parts) loop
      continue when parts[j] ~ '^[b-z]$' or (j > 1 and parts[j] = any (small));
      if parts[j] ~ '^[^[:alnum:]]*[a-z]' then
        bare := substring(parts[j] from '^[^[:alnum:]]*');
        parts[j] := bare || upper(substr(parts[j], length(bare) + 1, 1)) || substr(parts[j], length(bare) + 2);
      end if;
    end loop;
    words[i] := array_to_string(parts, '-');
  end loop;
  return array_to_string(words, '');
end $$;

create temporary table new_titles as
with titles as (
  select distinct unnest(array[tab ->> 'label', tab -> 'table' ->> 'title']
    || array(select idea ->> 'title' from jsonb_array_elements(tab -> 'learn') as idea)) as old
  from public.trick_pages, jsonb_array_elements(lesson -> 'sections') as tab
)
select old, pg_temp.title_case(old) as new from titles
where old is not null and pg_temp.title_case(old) <> old;

do $$
declare
  page record;
  words record;
  changed text;
begin
  for page in select model_id, lesson::text as lesson from public.trick_pages loop
    changed := page.lesson;
    for words in
      select
        edge.before || trim(both '"' from to_json(old)::text) || edge.after as old,
        edge.before || trim(both '"' from to_json(new)::text) || edge.after as new
      from new_titles, (values ('"label": "', '"'), ('"title": "', '"'), ('"**', '**"')) as edge (before, after)
    loop
      changed := replace(changed, words.old, words.new);
    end loop;
    if changed <> page.lesson then
      update public.trick_pages set lesson = changed::jsonb where model_id = page.model_id;
    end if;
  end loop;
end $$;

drop table new_titles;
drop function pg_temp.title_case(text);

-- The headings in the drawers of Learn.
update public.trick_pages page set section = new.section
from (values
  ('Equations and inequalities', 'Equations and Inequalities'),
  ('Powers and roots', 'Powers and Roots'),
  ('Whole numbers and decimals', 'Whole Numbers and Decimals'),
  ('Percents and ratios', 'Percents and Ratios'),
  ('Units and time', 'Units and Time'),
  ('Comparing, adding, subtracting', 'Comparing, Adding, Subtracting'),
  ('Any numbers', 'Any Numbers'),
  ('Special pairs', 'Special Pairs'),
  ('Sums of sequences', 'Sums of Sequences'),
  ('Finding one term', 'Finding One Term'),
  ('Cubes and roots', 'Cubes and Roots'),
  ('Adding and subtracting squares', 'Adding and Subtracting Squares')
) as new (old, section)
where page.section = new.old;

update public.trick_pages set title = replace(title, '-digit', '-Digit') where title like '%-digit%';
update public.mathgen_models set display_name = replace(display_name, '-digit', '-Digit')
where display_name like '%-digit%';

update public.contests set title = 'Weekly Competition' where title = 'Weekly competition';
do $$
begin
  execute replace(
    pg_get_functiondef('private.add_competitions()'::regprocedure),
    '''Weekly competition''', '''Weekly Competition'''
  );
end $$;
