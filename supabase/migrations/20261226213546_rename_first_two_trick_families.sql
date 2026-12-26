-- The owner's names for the first two drawers.
-- To undo: set them back to 'Times one number' and 'Two numbers'.
update public.trick_families set display_name = 'Multiplying by X' where name = 'times';
update public.trick_families set display_name = 'Multiplying Strategies' where name = 'two-numbers';
