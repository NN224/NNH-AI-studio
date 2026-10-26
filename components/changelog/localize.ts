import type { LocalizedText } from "@/config/changelog";
import { getBcp47Locale } from "@/lib/i18n/locale";

export function pickText(text: LocalizedText, locale: string): string {
  return locale === "ar" ? text.ar : text.en;
}

export function formatReleaseDate(isoDate: string, locale: string): string {
  return new Intl.DateTimeFormat(getBcp47Locale(locale), {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(isoDate));
}
