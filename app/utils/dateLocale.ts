import i18n from "../translation/i18n";

/** Locale for dates with month / weekday names, following the app language. */
export const getDateLocale = (englishLocale = "en-US"): string => {
  const language = i18n.language || "en";
  return language.startsWith("en") ? englishLocale : language;
};

/** e.g. "Dec 30, 2026" / "30. Dez. 2026" */
export const formatShortDate = (date: Date): string =>
  date.toLocaleDateString(getDateLocale(), {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
