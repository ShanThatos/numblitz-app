alter table public.trick_versions add column ideas text[] check (cardinality(ideas) > 0);
comment on column public.trick_versions.ideas is 'What a student would call "that one again". A test asks an idea only once or twice, whichever tricks ask it.';
