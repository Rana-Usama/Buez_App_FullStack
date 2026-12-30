import i18n from "../translation/i18n";
import { translateText } from "../translation/googleTranslation";

const translationCache = {};
// Tracks in-flight translations so concurrent requests for the same text
// share a single network call instead of stampeding the translation API.
const pendingTranslations = {};

// Machine translation for USER-GENERATED text only (descriptions, chat,
// reviews, custom titles). UI text and task types live in the locale files.
export const cachedTranslate = async (text) => {
  if (!text) return "";

  // i18n is the single source of truth, so this can never lag behind the UI.
  const currentLang = i18n.language || "en";
  const cacheKey = `${currentLang}-${text}`;

  if (translationCache[cacheKey]) {
    return translationCache[cacheKey];
  }

  // Re-use an in-flight request for the same text/language.
  if (pendingTranslations[cacheKey]) {
    return pendingTranslations[cacheKey];
  }

  const request = (async () => {
    try {
      const translated = await translateText(text, currentLang);
      // Failed request: show the original now, but let the next call retry.
      if (translated === null) return text;
      translationCache[cacheKey] = translated;
      return translated;
    } catch {
      return text;
    } finally {
      delete pendingTranslations[cacheKey];
    }
  })();

  pendingTranslations[cacheKey] = request;
  return request;
};