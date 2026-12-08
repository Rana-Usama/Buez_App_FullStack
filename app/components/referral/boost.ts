/** Post Boost helpers shared by the feed, task cards and the boost picker. */

const toMillis = (value: any): number => {
  if (!value) return 0;
  if (typeof value.toMillis === "function") return value.toMillis();
  if (typeof value.seconds === "number") return value.seconds * 1000;
  if (value instanceof Date) return value.getTime();
  if (typeof value === "string") return new Date(value).getTime() || 0;
  return 0;
};

/** `boostedUntil` (written only by the server) as epoch ms, 0 if none. */
export const getBoostedUntilMs = (post: { boostedUntil?: unknown } | null | undefined) =>
  toMillis(post?.boostedUntil);

export const isPostBoosted = (
  post: { boostedUntil?: unknown } | null | undefined,
  now = Date.now(),
) => getBoostedUntilMs(post) > now;

/** Boosted posts first; each group keeps the feed's own order (sort is stable). */
export const sortBoostedFirst = <T extends { boostedUntil?: unknown }>(
  posts: T[],
  now = Date.now(),
): T[] =>
  [...posts].sort(
    (a, b) => Number(isPostBoosted(b, now)) - Number(isPostBoosted(a, now)),
  );

export const formatBoostEnd = (date: Date, language?: string) => {
  try {
    return date.toLocaleString(language || undefined, {
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return date.toISOString().slice(0, 16).replace("T", " ");
  }
};
