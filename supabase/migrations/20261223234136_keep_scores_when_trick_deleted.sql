-- Deleting a trick used to delete every user's saved scores for it. Now the database refuses
-- to delete a trick that has scores. To retire one, set hidden = true instead: the scores
-- keep the trick's name. Deleting an account still deletes that user's scores.
-- To undo: the same statement with "on delete cascade".
alter table public.scores
  drop constraint scores_model_id_fkey,
  add constraint scores_model_id_fkey foreign key (model_id)
    references public.mathgen_models (id) on update cascade on delete restrict;
