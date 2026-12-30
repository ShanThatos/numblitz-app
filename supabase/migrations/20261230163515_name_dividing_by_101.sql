-- The page also teaches dividing by 101, so its name says so (the owner's wish, December 30, 2026). It stays one
-- page, because all three undo a multiplication in the same way.
-- To undo: the names were "Dividing by 11 & 111" and "11 & 111", and the drawer said "By 11, 27, 37 and 111", for
-- elementary school "By 11 and 111".
update public.trick_pages as page set title = 'Dividing by 11, 101 & 111', short = '11, 101 & 111'
from public.mathgen_models as trick
where trick.name = 'dividing_by_11' and page.model_id = trick.id;

-- iPhone apps from before the redesign read this one.
update public.mathgen_models set display_name = replace(display_name, 'Dividing by 11 & 111', 'Dividing by 11, 101 & 111')
where name = 'dividing_by_11';

update public.trick_families set about = 'By 11, 27, 37, 101 and 111', elementary_about = 'By 11, 101 and 111'
where name = 'dividing';
