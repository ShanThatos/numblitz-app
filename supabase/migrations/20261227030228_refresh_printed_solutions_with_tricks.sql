-- A trick's code can hold its solutions too, so the solutions of printed tests that are stored already
-- must be drawn again when that code changes, as they are when its row in trick_steps does.
-- Like there, the test itself stays, and a deleted file is drawn and stored at its next download.
-- To undo: drop function private.forget_printed_solutions_of_code() cascade;

create function private.forget_printed_solutions_of_code() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  delete from public.printed_files as f
  using public.printed_tests as t
  where t.id = f.test_id
    and f.file <> 'test'
    and exists (
      -- The questions of a test name the whole trick, and its code may be in several parts.
      with recursive tricks (name) as (
        select new.name::text
        union
        select m.name::text
        from tricks as part
        join public.mathgen_models as m
          on m.code ~ '^\s*@group\s' and part.name = any (regexp_split_to_array(m.code, '\s+'))
      )
      select 1 from tricks where t.questions @> jsonb_build_array(jsonb_build_object('name', tricks.name))
    );
  return null;
end $$;
revoke all on function private.forget_printed_solutions_of_code() from public;

create trigger forget_printed_solutions
after update of code on public.mathgen_models
for each row when (new.code is distinct from old.code)
execute function private.forget_printed_solutions_of_code();
