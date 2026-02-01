import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import {
  LOCALE_COOKIE_NAME,
  DEFAULT_LOCALE,
  isValidLocale,
  type Locale,
} from "@/lib/i18n/locale";

// next-intl requires default export
// eslint-disable-next-line import/no-default-export
export default getRequestConfig(async () => {
  let locale: Locale = DEFAULT_LOCALE;

  // 1. Check cookie first
  const cookieStore = await cookies();
  const cookieLocale = cookieStore.get(LOCALE_COOKIE_NAME)?.value;
  if (cookieLocale && isValidLocale(cookieLocale)) {
    locale = cookieLocale;
  } else {
    // 2. Check Accept-Language header
    const headerStore = await headers();
    const acceptLanguage = headerStore.get("accept-language");
    if (acceptLanguage) {
      // Parse Accept-Language header (e.g., "ar,en-US;q=0.9,en;q=0.8")
      const languages = acceptLanguage.split(",").map((lang) => {
        const [code] = lang.trim().split(";");
        return code.split("-")[0].toLowerCase();
      });

      for (const lang of languages) {
        if (isValidLocale(lang)) {
          locale = lang;
          break;
        }
      }
    }
  }

  return {
    locale,
    messages: (await import(`../messages/${locale}.json`)).default,
  };
});
