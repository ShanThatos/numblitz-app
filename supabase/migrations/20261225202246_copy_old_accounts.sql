-- The owner decided on December 25, 2026 to delete the old accounts with all their data, except the
-- owner's own (`keep`) and one that was used that day. This makes the copy, and
-- delete_old_accounts deletes them.
-- The copy deletes itself on January 22, 2027.

create table private.old_accounts_20261225 as
with gone as (
  select account.id
  from auth.users as account
  join private.account_use as used on used.account_id = account.id
  where not used.keep
    and account.created_at < '2026-12-24'
    and not exists (
      select from auth.sessions
      where user_id = account.id and updated_at >= '2026-12-24'
    )
)
select 'auth.users' as kind, to_jsonb(one) as contents
from auth.users as one where id in (select id from gone)
union all
select 'auth.identities', to_jsonb(one)
from auth.identities as one where user_id in (select id from gone)
union all
select 'auth.audit_log_entries', to_jsonb(one)
from auth.audit_log_entries as one
where payload ->> 'actor_id' in (select id::text from gone)
  or payload -> 'traits' ->> 'user_id' in (select id::text from gone)
union all
select 'public.profiles', to_jsonb(one)
from public.profiles as one where id in (select id from gone)
union all
select 'public.scores', to_jsonb(one)
from public.scores as one where user_id in (select id from gone)
union all
select 'public.tournament_students', to_jsonb(one)
from public.tournament_students as one where account_id in (select id from gone)
union all
select 'public.printed_tests', to_jsonb(one)
from public.printed_tests as one where account_id in (select id from gone);

alter table private.old_accounts_20261225 enable row level security;
revoke all on private.old_accounts_20261225 from public, anon, authenticated, service_role;
select cron.schedule(
  'drop-old-accounts-copy',
  '25 10 22 1 *',
  $$drop table if exists private.old_accounts_20261225; select cron.unschedule('drop-old-accounts-copy')$$
);
