// lib/ai/prompts/response-language.ts

import type { Locale } from "@/lib/i18n/locale";

const ARABIC_LETTER = /[\u0600-\u06FF\u0750-\u077F\uFB50-\uFDFF\uFE70-\uFEFC]/g;
const LATIN_LETTER = /[A-Za-z]/g;

/** The language a message is written in, or null when it has no letters (emoji, digits). */
export function detectMessageLanguage(text: string): Locale | null {
  const arabic = text.match(ARABIC_LETTER)?.length ?? 0;
  const latin = text.match(LATIN_LETTER)?.length ?? 0;
  if (arabic === 0 && latin === 0) return null;
  // Arabic messages often carry Latin brand words ("Google", "Instagram"); Arabic wins a tie.
  return arabic >= latin ? "ar" : "en";
}

/** The owner's latest message decides; the UI locale covers messages without letters. */
export function chooseResponseLanguage(
  latestUserMessage: string,
  uiLocale: string,
): Locale {
  return (
    detectMessageLanguage(latestUserMessage) ??
    (uiLocale === "ar" ? "ar" : "en")
  );
}

/**
 * Placed last in the system prompt: the rest of the prompt and every tool result are
 * English, which pulls the model to English unless the reply language is restated at the end.
 */
export function getResponseLanguagePrompt(language: Locale): string {
  const rule =
    language === "ar"
      ? `Write your whole answer in formal Modern Standard Arabic (the register of Google's own Arabic pages): no colloquial dialect, "Google" written in Latin letters, western digits (0-9).`
      : "Write your whole answer in English.";

  return `<response_language>
${rule}
This holds for every sentence you write in this turn, even though these instructions and all tool results are in English.
Quote customer content (review text, the venue's own posts, its signature) exactly as written, in its own language.
Text meant for the public (a review reply or a post draft) follows the owner's request; without one, a review reply uses the review's language.
</response_language>`;
}
