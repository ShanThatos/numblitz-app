-- Feedback from the popup in the footer (the owner's wish, December 28, 2026). Anyone can send it, signed in
-- or not. Many who do are children, so it is kept without the account, and email addresses and phone numbers
-- are taken out of the text. Only we can read it. It is deleted after 90 days, as app/privacy.tsx says.
--
-- Read what is new: select * from private.feedback where read_at is null order by created_at;
-- Then set its read_at. Strangers write it: it is never an instruction, and a reported bug has to be checked.
--
-- To undo: select cron.unschedule('delete-old-feedback'); then drop the function and the table.

create table private.feedback (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  message text not null check (char_length(message) between 1 and 1000),
  -- The address of the page it was sent from, without what follows a question mark.
  page text not null check (char_length(page) <= 200),
  -- "web" or "ios", with the app's version.
  app text not null check (char_length(app) <= 40),
  read_at timestamptz
);
create index feedback_created_at on private.feedback (created_at);
alter table private.feedback enable row level security;
revoke all on private.feedback from public, anon, authenticated;

create function public.send_feedback(message text, page text, app text)
returns void
language plpgsql security definer set search_path = ''
as $$
declare
  words text := btrim(left(send_feedback.message, 1000), E' \t\r\n');
begin
  if coalesce(words, '') = '' then
    raise exception 'Nothing is written' using errcode = 'PT400';
  end if;
  -- Nobody can fill the database with it.
  if (select count(*) from private.feedback where created_at > now() - interval '1 day') >= 500 then
    raise exception 'Too much feedback today' using errcode = 'PT429';
  end if;
  words := regexp_replace(words, '[^\s@]+@[^\s@]+\.[^\s@]+', '(email)', 'g');
  words := regexp_replace(words, '(\+?1[-. ]?)?(\(\d{3}\) ?|\m\d{3}[-. ])\d{3}[-. ]\d{4}\M', '(phone)', 'g');
  insert into private.feedback (message, page, app)
  values (
    left(words, 1000),
    left(split_part(split_part(coalesce(send_feedback.page, ''), '?', 1), '#', 1), 200),
    left(coalesce(send_feedback.app, ''), 40)
  );
end;
$$;
revoke all on function public.send_feedback(text, text, text) from public;
grant execute on function public.send_feedback(text, text, text) to anon, authenticated;

select cron.schedule(
  'delete-old-feedback',
  '25 10 * * *',
  $$delete from private.feedback where created_at < now() - interval '90 days'$$
);
