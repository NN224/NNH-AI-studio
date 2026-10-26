import type { Locale } from "./locale";

export const SITE_DEFAULT_LOCALE: Locale = "ar";
export const SITE_LOCALE_HEADER = "x-site-locale";
export const SITE_BASE_URL = "https://nnh.ae";

export const LOCALIZED_PUBLIC_PREFIXES: readonly string[] = [
  "/features",
  "/pricing",
  "/about",
  "/contact",
  "/faq",
  "/changelog",
  "/blog",
  "/compare",
  "/alternatives",
  "/tools",
  "/privacy",
  "/terms",
  "/status",
  "/preview",
];

export function isLocalizedPublicPath(path: string): boolean {
  if (!path) return false;
  const match = path.match(/^([^?#]*)/);
  const pathname = match ? match[1] : path;

  if (pathname === "/") return true;

  return LOCALIZED_PUBLIC_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(prefix + "/"),
  );
}

export function stripLocalePrefix(pathname: string): {
  locale: Locale;
  path: string;
} {
  if (pathname === "/en") {
    return { locale: "en", path: "/" };
  }
  if (pathname.startsWith("/en/")) {
    return { locale: "en", path: pathname.slice(3) };
  }
  if (pathname.startsWith("/en?") || pathname.startsWith("/en#")) {
    return { locale: "en", path: `/${pathname.slice(3)}` };
  }
  return { locale: "ar", path: pathname };
}

export function localizePath(path: string, locale: Locale): string {
  if (!path) return path;

  if (
    path.startsWith("http://") ||
    path.startsWith("https://") ||
    path.startsWith("//") ||
    path.startsWith("mailto:") ||
    path.startsWith("tel:") ||
    path.startsWith("#")
  ) {
    return path;
  }

  const match = path.match(/^([^?#]*)(.*)$/);
  const rawPathname = match ? match[1] : path;
  const suffix = match ? match[2] : "";

  const { path: cleanPathname } = stripLocalePrefix(rawPathname);

  if (!isLocalizedPublicPath(cleanPathname)) {
    return path;
  }

  if (locale === "ar") {
    return `${cleanPathname}${suffix}`;
  }

  if (cleanPathname === "/") {
    return `/en${suffix}`;
  }
  return `/en${cleanPathname}${suffix}`;
}

function toAbsoluteUrl(localizedPath: string): string {
  const match = localizedPath.match(/^([^?#]*)(.*)$/);
  const pathname = match ? match[1] : localizedPath;
  const suffix = match ? match[2] : "";

  if (pathname === "/" || pathname === "") {
    return `${SITE_BASE_URL}/${suffix}`;
  }
  const cleanPathname = pathname.replace(/\/+$/, "");
  return `${SITE_BASE_URL}${cleanPathname}${suffix}`;
}

export function buildAlternates(
  path: string,
  locale: Locale,
): { canonical: string; languages: Record<string, string> } {
  const arUrl = toAbsoluteUrl(localizePath(path, "ar"));
  const enUrl = toAbsoluteUrl(localizePath(path, "en"));
  const canonical = locale === "en" ? enUrl : arUrl;

  return {
    canonical,
    languages: {
      ar: arUrl,
      en: enUrl,
      "x-default": arUrl,
    },
  };
}
