-- The tutor's conversations get a name for the list of past ones, and keep a small copy of each photo.
-- Both go with the account. To remove one conversation, such as when a parent asks:
--   delete from public.tutor_chats where id = '…';
-- To undo: drop table public.tutor_photos; alter table public.tutor_chats drop column title;
-- after the function `tutor` is back on commit 502aa29 of numblitz-server.

alter table public.tutor_chats add column title text not null default '';

create table public.tutor_photos (
  id uuid primary key,
  chat_id uuid not null references public.tutor_chats (id) on delete cascade,
  type text not null check (type = 'image/jpeg'),
  -- In base64, about 1000 pixels wide.
  data text not null check (length(data) <= 400000),
  created_at timestamptz not null default now()
);
create index tutor_photos_chat_id_idx on public.tutor_photos (chat_id);
-- No rules, so only the service key gets in.
alter table public.tutor_photos enable row level security;
revoke all on public.tutor_photos from anon, authenticated;
grant select, insert, update, delete on public.tutor_photos to service_role;
