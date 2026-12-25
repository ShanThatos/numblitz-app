-- Anyone who is signed in can make tests to print now, 10 a month, which the Edge Function `contest`
-- checks. So the list of accounts that could is no longer used. It only had the owner's account.
-- To undo: make the table again as in the migration `add_printed_tests`, and deploy the function
-- from before this change.
drop table public.teachers;
