const sameDay = (one: Date, other: Date) =>
  one.toDateString() === other.toDateString();

/** When something happened, short: the time today, "yesterday", or the date. */
export function whenPosted(postedAt: string, now = new Date()): string {
  const posted = new Date(postedAt);
  if (sameDay(posted, now)) {
    const pad = (value: number) => String(value).padStart(2, "0");
    return `${pad(posted.getHours())}:${pad(posted.getMinutes())}`;
  }
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(posted, yesterday)) {
    return "yesterday";
  }
  return posted.toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
    ...(posted.getFullYear() === now.getFullYear() ? {} : { year: "numeric" }),
  });
}
