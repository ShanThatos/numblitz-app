-- Deletes the names and pictures that Google and Apple gave us before
-- save_name_and_grade_only_when_typed. The owner said yes on December 25, 2026.
-- To undo until January 1, 2027: copy them back from private.names_copy_20261225, with the triggers
-- named save_no_person disabled.

create table private.names_copy_20261225 as
  select 'profile' as kind, id::text, jsonb_build_object('name', full_name, 'picture', avatar_url) as saved
  from public.profiles
  union all
  select 'user', id::text, raw_user_meta_data from auth.users
  union all
  select 'identity', id::text, identity_data from auth.identities;
alter table private.names_copy_20261225 enable row level security;
revoke all on private.names_copy_20261225 from public, anon, authenticated, service_role;
select cron.schedule(
  'drop-names-copy',
  '30 10 1 1 *',
  $$drop table if exists private.names_copy_20261225; select cron.unschedule('drop-names-copy')$$
);

-- A name that a parent typed for a competition stays.
update public.profiles as profile
set avatar_url = null, full_name = student.name, grade = student.grade
from public.profiles as same
left join public.tournament_students as student on student.account_id = same.id
where same.id = profile.id;

-- The triggers take the names out of whatever is saved.
update auth.users set raw_user_meta_data = raw_user_meta_data;
update auth.identities set identity_data = identity_data;
update auth.audit_log_entries set payload = payload where payload::jsonb ? 'actor_name';
