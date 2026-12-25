-- Show the five new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('ratios_rates', 'two_equations', 'factoring_expanding', 'simplifying_square_roots', 'median_quartiles_spread');
