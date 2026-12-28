-- The search finds Triangle Centers by "median of a triangle", too.
update public.trick_pages set lesson = jsonb_set(jsonb_set(lesson,
  '{sections,1,find}', '["median of a triangle","centroid","balance point"]'),
  '{sections,2,find}', '["altitude of a triangle","height of a triangle","orthocenter"]')
where model_id = (select id from public.mathgen_models where name = 'triangle_centers');
