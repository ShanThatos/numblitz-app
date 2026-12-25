-- Show the five new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('right_triangles', 'order_of_operations', 'solving_for_x', 'slope_midpoint_distance', 'quadratic_roots');
