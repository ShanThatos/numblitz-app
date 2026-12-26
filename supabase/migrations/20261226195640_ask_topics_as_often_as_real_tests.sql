-- How often the Edge Function `contest` asks each version of a trick, so that number sense tests
-- have the same mix of topics as real ones. The values are private and were added by hand.
-- Null counts as 100, the usual chance. The function from before this ignores both columns.
-- To undo: deploy the function of the commit before, then drop both columns.
alter table public.trick_versions
  add column middle_chance int2 check (middle_chance > 0),
  add column elementary_chance int2 check (elementary_chance > 0);
comment on column public.trick_versions.middle_chance is
  'How often middle school tests ask it, compared with 100, the usual chance. Null is 100.';
comment on column public.trick_versions.elementary_chance is
  'How often elementary tests ask it, compared with 100, the usual chance. Null is 100.';
