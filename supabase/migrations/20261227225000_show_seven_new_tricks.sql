-- Show the seven new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('overlapping_groups', 'arrangements', 'grid_paths', 'probability_strategies', 'endless_roots', 'triangle_area_formulas', 'similar_shapes');
