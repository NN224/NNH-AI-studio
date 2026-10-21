import { stripLocalePrefix } from "@/lib/i18n/site-locale";

const INTERNAL_REDIRECT_BASE = "https://nnh.local";

export const DASHBOARD_PATH = "/dashboard";
export const SETTINGS_CONNECTED_PATH =
  "/dashboard/settings?tab=connected&success=google_connected";
export const ONBOARDING_CONNECTED_PATH = "/onboarding?connected=1";

export function sanitizeInternalPath(
  path: string | null | undefined,
  fallback: string,
): string {
  const trimmedPath = (path ?? "").trim();

  if (
    trimmedPath === "" ||
    !trimmedPath.startsWith("/") ||
    trimmedPath.startsWith("//")
  ) {
    return fallback;
  }

  try {
    const url = new URL(trimmedPath, INTERNAL_REDIRECT_BASE);
    return `${url.pathname}${url.search}${url.hash}`;
  } catch {
    return fallback;
  }
}

export function appendQueryParam(
  path: string,
  key: string,
  value: string,
): string {
  const url = new URL(path, INTERNAL_REDIRECT_BASE);
  url.searchParams.set(key, value);
  return `${url.pathname}${url.search}${url.hash}`;
}

export function buildPostLoginPath(
  requestedPath: string | null | undefined,
  planId?: string | null,
): string {
  const safePath = sanitizeInternalPath(requestedPath, DASHBOARD_PATH);
  const { path } = stripLocalePrefix(safePath);

  if ((planId ?? "").trim() === "" || !path.startsWith("/pricing")) {
    return safePath;
  }

  return appendQueryParam(safePath, "plan", planId ?? "");
}

export function getDefaultGoogleOAuthNextPath(
  onboardingCompleted: boolean,
): string {
  return onboardingCompleted
    ? SETTINGS_CONNECTED_PATH
    : ONBOARDING_CONNECTED_PATH;
}

export function resolveGoogleOAuthNextPath(
  requestedPath: string | null | undefined,
  onboardingCompleted: boolean,
): string {
  return sanitizeInternalPath(
    requestedPath,
    getDefaultGoogleOAuthNextPath(onboardingCompleted),
  );
}
