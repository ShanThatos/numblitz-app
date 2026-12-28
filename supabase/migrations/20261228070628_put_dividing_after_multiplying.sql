-- Dividing by 11 & 111 stands after all multiplying pages, where it is easier to see
-- (the owner's wish, December 28, 2026). To undo, set "order" back to 2.
update public.trick_pages set "order" = 12
where model_id = (select id from public.mathgen_models where name = 'dividing_by_11');
