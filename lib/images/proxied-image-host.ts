// Hosts listed in next.config images.remotePatterns. Google photo CDNs refuse
// direct browser loads (Chrome blocks them as ERR_BLOCKED_BY_ORB), so these
// must go through the Next image proxy; any other host is loaded directly.
const PROXIED_HOST_PATTERNS = [
  /(^|\.)googleusercontent\.com$/,
  /(^|\.)ggpht\.com$/,
  /(^|\.)googleapis\.com$/,
  /(^|\.)gstatic\.com$/,
  /(^|\.)googlevideo\.com$/,
  /^business\.google\.com$/,
  /(^|\.)supabase\.co$/,
];

export function isProxiedImageHost(url: string): boolean {
  try {
    const { hostname } = new URL(url);
    return PROXIED_HOST_PATTERNS.some((pattern) => pattern.test(hostname));
  } catch {
    return false;
  }
}
