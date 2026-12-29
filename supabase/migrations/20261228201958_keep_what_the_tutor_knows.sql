-- The tutor becomes one model with one conversation (the owner's wish, December 28, 2026). This column has
-- that conversation as the model knows it: its thoughts, tools and drawings, beside the messages that the
-- app shows. It has the answer in it, so it never goes to the app, and it names photos without having them,
-- because those are deleted after 30 days. `talk.ts` in numblitz-server explains it.
--
-- It goes with its row, like the rest of a conversation. Without a value the tutor starts from the messages,
-- so nothing has to be filled in, and an older version of the tutor ignores it.
alter table public.tutor_chats add column talk jsonb;
