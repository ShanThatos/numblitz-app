-- One student for each account, signed up by a parent. The Edge Function `contest` writes and reads
-- this table with the service key, and nobody else may, because of `token`.
-- The table is still empty, so nothing is lost.
-- To undo: run the table, its rule and its grant in add_tournaments again.

drop policy "Parents can see their own students." on public.students;
revoke all on public.students from anon, authenticated;

drop index public.students_parent_id_idx;
alter table public.students rename column parent_id to account_id;
alter table public.students rename constraint students_parent_id_fkey to students_account_id_fkey;
alter table public.students
  drop column nickname,
  add constraint students_account_id_key unique (account_id),
  add column name text not null check (name = btrim(name) and char_length(name) between 2 and 40),
  add column parent_email text not null check (char_length(parent_email) <= 200),
  -- Only in the parent's email. Whoever has it may say yes, or delete the student.
  add column token uuid not null default gen_random_uuid() unique,
  add column asks smallint not null default 0,
  add column asked_at timestamptz,
  -- When the parent said yes.
  add column agreed_at timestamptz,
  -- The email service's id of the second email.
  add column confirm_mail text;

comment on table public.students is
  'Children in tournaments. Delete a row to delete everything we keep about one.';
