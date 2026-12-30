-- In the drawer Fractions, comparing, adding and subtracting come before multiplying (the owner's wish, December 30, 2026).
-- To undo: subtract 3 from the four multiplying pages, add 4 to the others, and set `about` to 'Multiplying, comparing, reciprocals'.
update public.trick_pages set "order" = case section when 'Multiplying' then "order" + 3 else "order" - 4 end
where family = 'fraction-shortcuts';
update public.trick_families set about = 'Comparing, adding, multiplying' where name = 'fraction-shortcuts';
