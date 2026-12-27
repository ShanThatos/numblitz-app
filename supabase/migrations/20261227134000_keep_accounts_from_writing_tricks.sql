-- People who are signed in could write to tricks and categories as far as the grants went, and only
-- the row rules stopped them. No app has ever done so: tricks are changed with the database owner's
-- rights, and the trick editor uses the service key. Both keep theirs. Accounts still read the same,
-- and still save their own scores and profile.
--
-- To undo:
--   grant insert, update, delete, truncate, references, trigger
--     on public.mathgen_models, public.mathgen_categories to authenticated;
--   grant usage, update on sequence public.mathgen_models_id_seq,
--     public.mathgen_categories_id_seq to authenticated;
revoke insert, update, delete, truncate, references, trigger
  on public.mathgen_models, public.mathgen_categories
  from authenticated;

-- The counters that number new rows.
revoke usage, update
  on sequence public.mathgen_models_id_seq, public.mathgen_categories_id_seq
  from authenticated;
