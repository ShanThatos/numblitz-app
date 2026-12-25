-- Show the five new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('factorials', 'counting_probability', 'averages', 'angles_polygons', 'telescoping_infinite_sums');
