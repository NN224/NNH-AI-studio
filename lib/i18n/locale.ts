/**
 * Locale Management Utilities
 *
 * Handles locale detection, storage, and switching
 */

export const SUPPORTED_LOCALES = ["en", "ar"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const LOCALE_COOKIE_NAME = "NEXT_LOCALE";

/**
 * Get locale from cookie (client-side)
 */
export function getLocaleFromCookie(): Locale | null {
  if (typeof document === "undefined") return null;

  const cookies = document.cookie.split(";");
  for (const cookie of cookies) {
    const [name, value] = cookie.trim().split("=");
    if (name === LOCALE_COOKIE_NAME) {
      return isValidLocale(value) ? value : null;
    }
  }
  return null;
}

/**
 * Set locale cookie (client-side)
 */
export function setLocaleCookie(locale: Locale): void {
  if (typeof document === "undefined") return;

  // Set cookie for 1 year
  const maxAge = 60 * 60 * 24 * 365;
  document.cookie = `${LOCALE_COOKIE_NAME}=${locale};path=/;max-age=${maxAge};SameSite=Lax`;
}

/**
 * Get locale from browser preferences
 */
export function getLocaleFromBrowser(): Locale {
  if (typeof navigator === "undefined") return DEFAULT_LOCALE;

  // Check navigator.languages first (array of preferred languages)
  const languages = navigator.languages || [navigator.language];

  for (const lang of languages) {
    const normalizedLang = lang.toLowerCase().split("-")[0];
    if (isValidLocale(normalizedLang)) {
      return normalizedLang;
    }
  }

  return DEFAULT_LOCALE;
}

/**
 * Check if a string is a valid locale
 */
export function isValidLocale(locale: string): locale is Locale {
  return SUPPORTED_LOCALES.includes(locale as Locale);
}

/**
 * Get the best locale: cookie > browser > default
 */
export function getBestLocale(): Locale {
  // 1. Check cookie first
  const cookieLocale = getLocaleFromCookie();
  if (cookieLocale) return cookieLocale;

  // 2. Check browser preference
  const browserLocale = getLocaleFromBrowser();
  if (browserLocale) return browserLocale;

  // 3. Default
  return DEFAULT_LOCALE;
}

/**
 * Get locale display name
 */
export function getLocaleDisplayName(locale: Locale): string {
  const names: Record<Locale, string> = {
    en: "English",
    ar: "العربية",
  };
  return names[locale];
}

/**
 * Get locale flag emoji
 */
export function getLocaleFlag(locale: Locale): string {
  const flags: Record<Locale, string> = {
    en: "🇺🇸",
    ar: "🇦🇪",
  };
  return flags[locale];
}

/**
 * Check if locale is RTL
 */
export function isRTL(locale: Locale): boolean {
  return locale === "ar";
}
