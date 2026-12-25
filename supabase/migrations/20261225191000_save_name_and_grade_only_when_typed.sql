-- Accounts keep the name and grade that someone types into NumBlitz, and nothing from Google or
-- Apple but the email address.
-- To undo: drop the triggers, function save_student and both columns below, and put back
-- handle_new_user as it was: it also copied full_name and avatar_url from new.raw_user_meta_data.

alter table public.profiles
  add column grade smallint check (grade between 1 and 12);
comment on column public.profiles.full_name is
  'The student, as typed by whoever uses the account.';
comment on column public.profiles.avatar_url is
  'Always empty. iPhone versions 1.1.0 and 1.2.0 still read it.';

-- A student's grade changes, but not in old results.
alter table public.tournament_entries
  add column grade smallint check (grade between 1 and 12);
update public.tournament_entries as entry
set grade = student.grade
from public.tournament_students as student
where student.id = entry.student_id;

-- The Edge Function `contest` checks the name first.
create function public.save_student(account uuid, name text, grade integer)
returns void
language sql
security invoker
set search_path to ''
as $$
  update public.profiles
  set full_name = save_student.name, grade = save_student.grade
  where id = account;
  update public.tournament_students
  set name = save_student.name, grade = save_student.grade
  where account_id = account;
$$;
revoke all on function public.save_student from public, anon, authenticated;
grant execute on function public.save_student to service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

-- iPhone versions 1.1.0 and 1.2.0 send the name from Apple and a picture. Refusing would show them
-- an error, so the rest of the row is saved without these.
create function private.keep_typed_profile()
returns trigger
language plpgsql
set search_path to ''
as $$
begin
  if current_user in ('anon', 'authenticated') then
    if tg_op = 'INSERT' then
      new.full_name := null;
      new.avatar_url := null;
      new.grade := null;
    else
      new.full_name := old.full_name;
      new.avatar_url := old.avatar_url;
      new.grade := old.grade;
    end if;
  end if;
  return new;
end;
$$;
create trigger keep_typed_profile before insert or update on public.profiles
  for each row execute function private.keep_typed_profile();

-- Google sends the name and picture again at every sign-in, and Supabase would save them each time.
create function private.without_person(given jsonb)
returns jsonb
language sql
immutable
set search_path to ''
as $$
  select given - array[
    'name', 'full_name', 'given_name', 'family_name', 'nickname', 'preferred_username',
    'user_name', 'avatar_url', 'picture'
  ];
$$;

create function private.save_no_person()
returns trigger
language plpgsql
security definer
set search_path to ''
as $$
begin
  if tg_table_name = 'users' then
    new.raw_user_meta_data := private.without_person(new.raw_user_meta_data);
  elsif tg_table_name = 'identities' then
    new.identity_data := private.without_person(new.identity_data);
  else
    -- The log of sign-ins.
    new.payload := (new.payload::jsonb - 'actor_name')::json;
  end if;
  return new;
end;
$$;
create trigger save_no_person before insert or update of raw_user_meta_data on auth.users
  for each row execute function private.save_no_person();
create trigger save_no_person before insert or update of identity_data on auth.identities
  for each row execute function private.save_no_person();
create trigger save_no_person before insert or update of payload on auth.audit_log_entries
  for each row execute function private.save_no_person();
