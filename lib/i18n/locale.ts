export type Locale = "en" | "ar";

export const SUPPORTED_LOCALES: Locale[] = ["en", "ar"];
export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "locale";

const LOCALE_MAP: Record<Locale, string> = {
  en: "en-US",
  // Gregorian dates and western digits (ar-SA would give Hijri dates and Arabic-Indic digits).
  ar: "ar-AE-u-nu-latn",
};

export function getBcp47Locale(locale: string): string {
  if (locale in LOCALE_MAP) {
    return LOCALE_MAP[locale as Locale];
  }
  return locale;
}

export function isValidLocale(value: string): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function isRTL(locale: Locale): boolean {
  return locale === "ar";
}

export function getLocaleDisplayName(locale: Locale): string {
  return locale === "ar" ? "العربية" : "English";
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const cookies = document.cookie.split(";").map((cookie) => cookie.trim());
  for (const cookie of cookies) {
    if (cookie.startsWith(`${name}=`)) {
      return decodeURIComponent(cookie.slice(name.length + 1));
    }
  }
  return null;
}

export function setLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return;
  const isSecureContext =
    typeof location !== "undefined" && location.protocol === "https:";
  const maxAge = 60 * 60 * 24 * 365;
  const securePart = isSecureContext ? "; secure" : "";
  document.cookie = `${LOCALE_COOKIE_NAME}=${encodeURIComponent(
    locale,
  )}; path=/; max-age=${maxAge}; samesite=lax${securePart}`;
}

export function getBestLocale(): Locale {
  const cookieLocale = readCookie(LOCALE_COOKIE_NAME);
  if (
    cookieLocale !== undefined &&
    cookieLocale !== null &&
    cookieLocale !== "" &&
    isValidLocale(cookieLocale)
  ) {
    return cookieLocale;
  }

  if (typeof navigator !== "undefined") {
    const candidates = [navigator.language, ...(navigator.languages ?? [])].map(
      (lang) => lang.split("-")[0].toLowerCase(),
    );

    for (const lang of candidates) {
      if (isValidLocale(lang)) {
        return lang;
      }
    }
  }

  return DEFAULT_LOCALE;
}
