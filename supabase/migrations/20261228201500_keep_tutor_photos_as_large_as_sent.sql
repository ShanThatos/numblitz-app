-- The tutor keeps each photo as the AI model gets it, at most 1600 pixels, because small print couldn't be
-- read in the copies of 1000 pixels that it kept before. Still for 30 days: see `do_tutor_chores`.
-- The most here is what the function `tutor` takes.
-- To undo, once the function `tutor` is back on commit 5e7b310 of numblitz-server:
--   delete from public.tutor_photos where length(data) > 400000;
--   and the same constraint again with 400000.

alter table public.tutor_photos
  drop constraint tutor_photos_data_check,
  add constraint tutor_photos_data_check check (length(data) <= 4000000);
