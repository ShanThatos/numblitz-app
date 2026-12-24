-- The new app shows each trick on a page drawn from data, sorts tricks into
-- families, and finds tricks for a typed problem. All of it is new tables, so
-- the tables that older app versions read stay as they are.
-- To undo: drop view public.tricks_view; drop table public.trick_search, public.trick_pages, public.trick_families;

create table public.trick_families (
  name text primary key,
  display_name text not null,
  "order" integer not null
);
alter table public.trick_families enable row level security;
create policy "Anyone can read trick families" on public.trick_families
  for select to anon, authenticated using (true);
revoke all on public.trick_families from anon, authenticated;
grant select on public.trick_families to anon, authenticated;

-- Read through tricks_view, which leaves out hidden tricks.
create table public.trick_pages (
  model_id bigint primary key references public.mathgen_models (id) on delete cascade,
  family text not null references public.trick_families (name) on update cascade,
  "order" integer not null,
  title text not null,
  example text not null,
  typing jsonb not null default '{}',
  page jsonb not null
);
create index trick_pages_family_idx on public.trick_pages (family);
alter table public.trick_pages enable row level security;
revoke all on public.trick_pages from anon, authenticated;
comment on column public.trick_pages.example is 'The problem on the trick''s tile, such as 37 × 5';
comment on column public.trick_pages.typing is 'Where typing starts, by problem name, with * for all others: left-to-right, right-to-left or two-parts';
comment on column public.trick_pages.page is 'The explanation. Its form is TrickPage in lib/trickPage.ts of numblitz-app';

-- When each trick works. Private, read only by the problems function.
create table public.trick_search (
  model_id bigint primary key references public.mathgen_models (id) on delete cascade,
  rules jsonb not null
);
alter table public.trick_search enable row level security;
revoke all on public.trick_search from anon, authenticated;
comment on column public.trick_search.rules is 'A list of SearchRule, see supabase/functions/problems/search.ts of numblitz-server';

-- Like mathgen_models_view, this runs with its owner's rights, because
-- mathgen_models also holds the private code of each trick.
create view public.tricks_view as
select
  models.id,
  models.name,
  models.category_name,
  pages.title,
  pages.family,
  pages."order",
  pages.example,
  pages.typing,
  pages.page
from public.mathgen_models as models
join public.trick_pages as pages on pages.model_id = models.id
where not models.hidden;
revoke all on public.tricks_view from anon, authenticated;
grant select on public.tricks_view to anon, authenticated;
