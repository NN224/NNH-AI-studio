import type { Locale } from "./locale";
import { localizePath } from "./site-locale";

/**
 * Full-page navigation to a public marketing page in the language currently
 * shown. A client transition would keep the root layout (html lang, message
 * bundle) of the page being left, so a dashboard in English could show an
 * Arabic pricing page with English UI chrome.
 */
export function goToPublicPage(path: string): void {
  const locale: Locale =
    document.documentElement.lang === "en" ? "en" : "ar";
  window.location.assign(localizePath(path, locale));
}
