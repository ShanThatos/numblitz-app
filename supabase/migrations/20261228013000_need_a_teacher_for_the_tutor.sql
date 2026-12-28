-- The tutor's words always come from the model in `teacher`: the owner chose one strong model for every
-- problem, and the code for working without it is gone.
-- To undo: alter table private.tutor_setup alter column teacher drop not null;

alter table private.tutor_setup alter column teacher set not null;
