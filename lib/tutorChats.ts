import { DateTime } from "luxon";

/** Conversations, the newest first, under the names of when they were last used. */
export const byAge = <Chat extends { updated_at: string }>(
  chats: Chat[],
  now: DateTime = DateTime.now(),
) => {
  const today = now.startOf("day");
  const groups = [
    { name: "Today", since: today },
    { name: "Yesterday", since: today.minus({ days: 1 }) },
    { name: "Last 7 Days", since: today.minus({ days: 7 }) },
    { name: "Older", since: null },
  ].map(({ name, since }) => ({ name, since, chats: [] as Chat[] }));
  for (const chat of chats) {
    const used = DateTime.fromISO(chat.updated_at);
    groups.find(({ since }) => !since || used >= since)?.chats.push(chat);
  }
  return groups
    .filter(({ chats }) => chats.length)
    .map(({ name, chats }) => ({ name, chats }));
};

/**
 * Whether the tutor is about to name this conversation, with its first answer.
 * After some minutes no answer comes any more.
 */
export const isUnnamed = (chat: { title: string; updated_at: string }) =>
  !chat.title &&
  DateTime.fromISO(chat.updated_at) > DateTime.now().minus({ minutes: 3 });

/** For the id of a conversation. Browsers have their own only on secure pages, and iPhones none. */
export const randomId = () =>
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
