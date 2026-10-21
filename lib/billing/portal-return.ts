import { getAppUrl } from "@/lib/utils";
import { sanitizeInternalPath } from "@/lib/auth/redirect-utils";

export const DEFAULT_PORTAL_RETURN_PATH = "/dashboard/settings?tab=billing";

export function resolvePortalReturnUrl(path?: string | null): string {
  const safePath = sanitizeInternalPath(path, DEFAULT_PORTAL_RETURN_PATH);
  const baseUrl = getAppUrl();
  return `${baseUrl}${safePath}`;
}
