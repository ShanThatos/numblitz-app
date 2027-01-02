import { dateOf } from "~/lib/dates";

export const byAge = <Chat extends { updated_at: string }>(
  chats: Chat[],
  now = new Date(),
) => {
  const daysAgo = (days: number) =>
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - days);
  const groups = [
    { name: "Today", since: daysAgo(0) },
    { name: "Yesterday", since: daysAgo(1) },
    { name: "Last 7 Days", since: daysAgo(7) },
    { name: "Older", since: null },
  ].map(({ name, since }) => ({ name, since, chats: [] as Chat[] }));
  for (const chat of chats) {
    const used = dateOf(chat.updated_at);
    groups.find(({ since }) => !since || used >= since)?.chats.push(chat);
  }
  return groups
    .filter(({ chats }) => chats.length)
    .map(({ name, chats }) => ({ name, chats }));
};

export const isUnnamed = (chat: { title: string; updated_at: string }) =>
  !chat.title && Date.now() - Date.parse(chat.updated_at) < 3 * 60_000;

/** Browsers have their own only on secure pages, and iPhones none. */
export const randomId = () =>
  "xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g, () =>
    Math.floor(Math.random() * 16).toString(16),
  );
