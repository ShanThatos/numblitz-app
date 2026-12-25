-- How to reach the owner, shown on /privacy and /support. The values are set by hand and never in git,
-- so that an old address doesn't stay in its history.
-- To undo: drop table public.contact;
create table public.contact (
  only_row boolean primary key default true check (only_row),
  name text not null,
  address text not null,
  phone text not null,
  email text not null
);
alter table public.contact enable row level security;
revoke all on public.contact from anon, authenticated;
grant select on public.contact to anon, authenticated;
create policy "Anyone can read how to reach us" on public.contact for select using (true);
