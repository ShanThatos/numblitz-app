-- Drops what only iPhone apps before 1.5.1 used. Apply it after the function `contest` stopped
-- reading `name` and `grade` of `tournament_codes` (numblitz-server, pull request 149).
--
-- To undo: add the columns and views again, as in earlier migrations. What they held is in
-- /mnt/project-files/backups/old-app-columns-2027-01-02.

-- Deleting an account where a parent gave an email takes their code in every app now.
create or replace function public.delete_user() returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if public.my_deletion_email() is not null
    and not exists (
      select from private.allowed_deletions
      where account_id = auth.uid() and allowed_at > now() - interval '15 minutes'
    )
  then
    raise exception 'A parent has to agree' using errcode = 'PT403';
  end if;
  delete from auth.users where id = auth.uid();
end;
$$;

drop function if exists public.get_trick_of_the_day();
drop view if exists public.dashboard_average_scores_view;
drop view if exists public.dashboard_completed_scores_view;
drop view if exists public.mathgen_models_view;
drop function if exists private.old_explanation(jsonb);
drop function if exists private.old_lines(jsonb, jsonb);
drop function if exists private.old_line(text, jsonb);

-- As before, without `page`, and with the pages about estimating for every app.
drop view public.tricks_view;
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
  pages.lesson,
  (
    select case when pages.in_elementary or count(versions.elementary) > 0 then 'main' end
    from public.trick_versions versions
    where versions.trick = models.name
  ) as elementary,
  jsonb_build_object(
    'find', pages.lesson -> 'find',
    'tabs', (
      select jsonb_agg(jsonb_build_object(
        'label', parts.section -> 'label',
        'find', parts.section -> 'find',
        'problem', parts.section -> 'problem'
      ) order by parts.place)
      from jsonb_array_elements(pages.lesson -> 'sections') with ordinality parts (section, place)
    )
  ) as topics,
  pages.lesson ->> 'inside' as inside,
  pages.timed,
  pages.section,
  pages.short,
  pages.for_members and (select topics_locked from private.membership_switch) as for_members,
  pages.searched,
  (
    select jsonb_agg(jsonb_build_object(
      'name', others.name, 'category_name', others.category_name, 'title', other_pages.title
    ) order by array_position(pages.related, others.name))
    from public.mathgen_models others
    join public.trick_pages other_pages on other_pages.model_id = others.id
    where others.name = any (pages.related) and not others.hidden
  ) as related,
  (
    select jsonb_build_object('title', families.display_name, 'tab', families.tab)
    from public.trick_families families
    where families.name = pages.family
  ) as drawer
from public.mathgen_models models
join public.trick_pages pages on pages.model_id = models.id
where not models.hidden;
revoke all on public.tricks_view from anon, authenticated;
grant select on public.tricks_view to anon, authenticated;
grant all on public.tricks_view to service_role;

-- Ideas without steps were also repeated in `why`, which no app shows. The printed explanations stay
-- the same, so they needn't be drawn again.
alter table public.trick_pages disable trigger forget_printed_lessons;
update public.trick_pages
set lesson = jsonb_set(lesson, '{sections}', (
  select jsonb_agg(case
    when section ? 'learn' and jsonb_array_length(coalesce(section -> 'steps', '[]')) = 0
      then section - 'why'
    else section end order by place)
  from jsonb_array_elements(lesson -> 'sections') with ordinality parts (section, place)
))
where jsonb_path_exists(lesson, '$.sections[*] ? (exists (@.learn) && exists (@.why))');
alter table public.trick_pages enable trigger forget_printed_lessons;

alter table public.trick_pages drop column page;
alter table public.mathgen_models
  drop constraint mathgen_models_category_name_fkey,
  drop column display_name,
  drop column display_image,
  drop column display_image_equation,
  drop column difficulty,
  drop column explanation;
drop table public.mathgen_categories;

-- Only the function `contest` writes profiles.
drop policy "Users can insert their own profile." on public.profiles;
drop policy "Users can update own profile." on public.profiles;
revoke all on public.profiles from authenticated;
grant select on public.profiles to authenticated;
drop trigger keep_typed_profile on public.profiles;
drop function private.keep_typed_profile();
-- `recently_viewed` has the topics that 5 accounts opened in version 1.1.0. The owner said to delete
-- them (January 2, 2027), so no copy is kept. `avatar_url` is empty.
alter table public.profiles drop column avatar_url, drop column recently_viewed;

-- Nobody registers any more.
alter table public.tournament_codes drop column name, drop column grade;
