-- Show the five new tricks. To undo, set hidden back to true for the same names.
update public.mathgen_models set hidden = false
where name in ('multiplying_two_numbers_ending_in_5', 'solids', 'absolute_value', 'remainders', 'fibonacci_sums');
