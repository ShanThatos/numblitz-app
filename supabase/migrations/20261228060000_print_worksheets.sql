-- The page for tests to print also makes worksheets (the owner's wish, December 28, 2026): problems of
-- the topics that someone picks. The Edge Function `contest` of numblitz-server makes and deletes them.
-- Its limit is for each day now, not for each month, so the stored PDFs can't grow without end:
-- each account keeps those of its latest 20 prints, and all together those of the latest 500. That is
-- about 100 MB. The questions stay, and the website draws a missing PDF again.
-- To undo: delete from public.printed_tests where subject = 'worksheet'; drop the three new columns, the
-- checks that name 'worksheet' or 'lessons', the two new functions with their triggers, and add the old
-- checks again as in the migrations `add_general_math_prints` and `store_printed_files`.

alter table public.printed_tests
  -- [{ "name": "squares", "count": 10 }], in the order of the page.
  add column topics jsonb,
  add column shuffled boolean,
  add column length smallint generated always as (jsonb_array_length(questions)) stored,
  alter column level drop not null,
  drop constraint printed_tests_subject_check,
  add constraint printed_tests_subject_check check (subject in ('number_sense', 'math', 'worksheet')),
  add constraint printed_tests_worksheet_check check (
    case when subject = 'worksheet'
      then level is null and topics is not null and shuffled is not null
      else level is not null and topics is null and shuffled is null
    end
  );

alter table public.printed_files
  drop constraint printed_files_file_check,
  add constraint printed_files_file_check check (file in ('test', 'key', 'lessons', 'all'));
create index printed_files_created_at_idx on public.printed_files (created_at desc);

create function private.keep_latest_printed_files() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.printed_files as f
  using (
    select t.id,
      row_number() over (partition by t.account_id order by t.created_at desc) as of_account,
      row_number() over (order by t.created_at desc) as of_all
    from public.printed_tests as t
    where exists (select 1 from public.printed_files as x where x.test_id = t.id)
  ) as ranked
  where f.test_id = ranked.id and (ranked.of_account > 20 or ranked.of_all > 500);
  return null;
end $$;
revoke all on function private.keep_latest_printed_files() from public;

create trigger keep_latest_printed_files
after insert on public.printed_files
for each statement execute function private.keep_latest_printed_files();

-- A worksheet comes with the explanations of its topics, so a corrected one must be drawn again.
create function private.forget_printed_lessons() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.printed_files as f
  using public.printed_tests as t, public.mathgen_models as m
  where m.id = new.model_id
    and t.id = f.test_id
    and f.file in ('lessons', 'all')
    and t.topics @> jsonb_build_array(jsonb_build_object('name', m.name));
  return null;
end $$;
revoke all on function private.forget_printed_lessons() from public;

create trigger forget_printed_lessons
after update of lesson, title on public.trick_pages
for each row when (new.lesson is distinct from old.lesson or new.title is distinct from old.title)
execute function private.forget_printed_lessons();
