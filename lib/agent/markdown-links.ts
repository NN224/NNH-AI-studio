import { sanitizeUrl } from "@/lib/utils";

function isInternalPathHref(href: string): boolean {
  return href.startsWith("/") && href.startsWith("//") !== true;
}

function isRelativeTabHref(href: string): boolean {
  return /^\/[a-z0-9-]+(?:[?#].*)?$/i.test(href);
}

export function resolveMarkdownHref(
  href: string | undefined,
  basePath?: string,
): { href: string; isInternal: boolean; isTabLink: boolean } | null {
  const safeHref = sanitizeUrl(href);
  if (safeHref === null) {
    return null;
  }

  const isInternal = isInternalPathHref(safeHref);
  const isTabLink = isInternal && isRelativeTabHref(safeHref);

  if (isTabLink && basePath !== undefined && basePath !== "") {
    const fullPath = sanitizeUrl(`${basePath}${safeHref}`);
    if (fullPath === null) {
      return null;
    }

    return { href: fullPath, isInternal: true, isTabLink: true };
  }

  return { href: safeHref, isInternal, isTabLink };
}
