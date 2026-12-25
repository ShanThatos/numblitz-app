-- tournament_students and tournament_entries replaced these before anyone used them.
-- To undo: run their part of add_tournaments again.

do $$
begin
  if exists (select from public.students) or exists (select from public.contest_entries) then
    raise exception 'These tables should be empty.';
  end if;
end
$$;

drop table public.contest_entries;
drop table public.students;
