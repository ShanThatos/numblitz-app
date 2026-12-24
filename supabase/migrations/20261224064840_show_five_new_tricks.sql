-- Show the five new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('exponent_rules', 'divisors', 'repeating_decimals', 'area_perimeter_volume', 'unit_conversions');
