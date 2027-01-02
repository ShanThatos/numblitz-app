/** A day without a time, such as "2026-12-27", is that day wherever the device is. */
export const dateOf = (iso: string) =>
  new Date(iso.length === 10 ? `${iso}T00:00` : iso);

/** "January 2", "January 2, 2027" with the year, or "Jan 2" when short. */
export const monthDay = (
  date: Date,
  { year, short }: { year?: boolean; short?: boolean } = {},
) =>
  date.toLocaleDateString("en-US", {
    month: short ? "short" : "long",
    day: "numeric",
    year: year ? "numeric" : undefined,
  });

export const weekday = (date: Date) =>
  date.toLocaleDateString("en-US", { weekday: "long" });

/** "8:00 PM" */
export const clockTime = (date: Date) => {
  const hours = date.getHours();
  const minutes = date.getMinutes().toString().padStart(2, "0");
  return `${(hours % 12 || 12).toString()}:${minutes} ${hours < 12 ? "AM" : "PM"}`;
};

export const isSameDay = (a: Date, b: Date) =>
  a.toDateString() === b.toDateString();

/** "January 2, 8:00 PM" */
export const dayAndTime = (iso: string) =>
  `${monthDay(dateOf(iso))}, ${clockTime(dateOf(iso))}`;

/** "Jan 2, 2027, 8:00 PM", written as the device writes dates. */
export const localDateTime = (iso: string) =>
  dateOf(iso).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
