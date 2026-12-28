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
    { name: "Last 7 days", since: today.minus({ days: 7 }) },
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
