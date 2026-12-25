-- Everyone in a tournament gets the same questions, and each comes from a version of a trick that
-- suits its place, such as the trick's easy problems.
-- To undo: drop table public.trick_versions; alter table public.contests drop column questions;

create table public.trick_versions (
  -- The trick's page. Its problems come from `parts`, or from `rules` alone when there are none.
  trick text not null,
  version text not null,
  -- Tricks that feel alike share a kind, and aren't asked close together.
  kind text not null,
  -- Names in mathgen_models.
  parts text[] not null default '{}',
  -- Lines added to each part's code, such as a condition that keeps only easy numbers.
  rules text not null default '',
  -- The first and last question it suits, or null if that level never asks it.
  middle smallint[] check (cardinality(middle) = 2 and 1 <= middle[1] and middle[1] <= middle[2] and middle[2] <= 80),
  elementary smallint[] check (
    cardinality(elementary) = 2 and 1 <= elementary[1] and elementary[1] <= elementary[2] and elementary[2] <= 80
  ),
  primary key (trick, version)
);
comment on table public.trick_versions is
  'Private, like the tricks'' code: which problems of each trick go where on a tournament test.';

-- No rules, so only the service key gets in.
alter table public.trick_versions enable row level security;
revoke all on public.trick_versions from anon, authenticated;

alter table public.contests
  -- The Edge Function `contest` makes these once. They have the answers, so nobody else may read them.
  add column questions jsonb check (jsonb_array_length(questions) = 80),
  -- Nothing uses it any more: the questions name their tricks. It can be dropped.
  alter column plan drop not null;

-- Someone reads the questions before a tournament is shown. Not checked for older rows.
alter table public.contests
  add constraint contests_shown_with_questions check (hidden or questions is not null);
