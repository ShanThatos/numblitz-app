-- How to work out a trick's problems step by step, with their own numbers. The results pages show
-- it for each missed problem. Private like the code of the tricks, so the rows aren't in git: the
-- functions `problems` and `contest` read them, and give steps only for a problem that comes with
-- its answer, or once the results of a test are out. The form is described in
-- supabase/functions/problems/steps.ts of numblitz-server. A trick without a row has no steps.
-- To undo: drop table public.trick_steps; the pages then show no steps.

create table public.trick_steps (
  model_id bigint primary key references public.mathgen_models (id) on delete cascade,
  code text not null
);
alter table public.trick_steps enable row level security;
revoke all on public.trick_steps from anon, authenticated;
comment on column public.trick_steps.code is 'Ways to solve the problems, see supabase/functions/problems/steps.ts of numblitz-server';
