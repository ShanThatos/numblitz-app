-- NumBlitz is for grades 3 to 8 only (the owner's wish, December 26, 2026). No row had another
-- grade then. Deploy the function `contest` with the same limits first, so that iPhone apps that
-- still offer other grades get a clear answer.

alter table public.profiles
  drop constraint profiles_grade_check,
  add constraint profiles_grade_check check (grade between 3 and 8);
alter table public.tournament_codes
  drop constraint tournament_codes_grade_check,
  add constraint tournament_codes_grade_check check (grade between 3 and 8);
alter table public.tournament_entries
  drop constraint tournament_entries_grade_check,
  add constraint tournament_entries_grade_check check (grade between 3 and 8);
alter table public.tournament_students
  drop constraint tournament_students_grade_check,
  add constraint tournament_students_grade_check check (grade between 3 and 8);

-- Only the lowest grade changes, from 1 to 3.
create or replace function private.can_compete(student public.tournament_students, contest public.contests)
returns boolean
language sql
stable
set search_path = ''
as $$
  select (not contest.hidden or student.account_id = any (contest.testers))
    -- The same grades as `GRADES` in handler.ts.
    and student.grade between case contest.level when 'elementary' then 3 else 6 end
                          and case contest.level when 'elementary' then 5 else 8 end
    and (not contest.members_only or exists (
      select from public.membership_of(student.account_id) member
      where greatest(member.free_until, member.paid_until) > contest.opens_at
        -- A payment renews by itself, unless it was canceled.
        or member.paid_until is not null and not exists (
          select from public.memberships paid
          where paid.account_id = student.account_id and paid.ends_at <= contest.opens_at
        )
    ));
$$;
