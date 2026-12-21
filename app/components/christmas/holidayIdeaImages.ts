import { Image } from "react-native";
import { createLogger } from "../../utils/logger";
import type { PostHolidayIdea } from "./ChristmasPostIdeasCard";

const log = createLogger("HolidayIdeaImages");

/**
 * Default photos for Post Request "Holiday ideas" when the user adds no photo.
 * URLs are stored on the post as-is (no upload), already sized like the
 * category defaults (w=800, q=60).
 */
const unsplash = (id: string) =>
  `https://images.unsplash.com/photo-${id}?q=60&w=800&auto=format&fit=crop`;

export const HOLIDAY_IDEA_IMAGES: Record<PostHolidayIdea["key"], string[]> = {
  tree: [
    unsplash("1543589077-47d81606c1bf"),
    unsplash("1576919228236-a097c32a5cd4"),
    unsplash("1544967082-d9d25d867d66"),
  ],
  decorating: [
    unsplash("1482517967863-00e15c9b44be"),
    unsplash("1545622783-b3e021430fee"),
    unsplash("1512389142860-9c449e58a543"),
  ],
  gifts: [
    unsplash("1512389142860-9c449e58a543"),
    unsplash("1513297887119-d46091b24bfa"),
    unsplash("1607344645866-009c320b63e0"),
  ],
  party: [
    unsplash("1530103862676-de8c9debad1d"),
    unsplash("1527515637462-cff94eecc1ac"),
  ],
  snow: [
    unsplash("1418985991508-e47386d96a71"),
    unsplash("1491002052546-bf38f186af56"),
    unsplash("1517299321609-52687d1bc55a"),
  ],
};

const PREFETCH_TIMEOUT_MS = 3000;

const isReachable = async (url: string) => {
  try {
    return await Promise.race<boolean>([
      Image.prefetch(url),
      new Promise<boolean>((resolve) =>
        setTimeout(() => resolve(false), PREFETCH_TIMEOUT_MS),
      ),
    ]);
  } catch {
    return false;
  }
};

/**
 * Random photo for the idea, checked with Image.prefetch so a dead link is
 * never saved on the post. Returns null when none loads; the caller then
 * falls back to the regular category image.
 */
export const pickHolidayIdeaImage = async (
  key: PostHolidayIdea["key"],
): Promise<string | null> => {
  const pool = [...(HOLIDAY_IDEA_IMAGES[key] ?? [])].sort(
    () => Math.random() - 0.5,
  );
  for (const url of pool) {
    if (await isReachable(url)) return url;
    log.warn("Holiday idea image failed to load", { key, url });
  }
  return null;
};
