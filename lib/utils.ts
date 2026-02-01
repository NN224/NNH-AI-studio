import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";
import DOMPurify from "dompurify";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Sanitize and validate URLs to prevent XSS attacks
 * Uses DOMPurify for sanitization + custom protocol whitelist
 * Only allows http:, https:, mailto:, and tel: protocols
 * Blocks javascript:, data:, vbscript:, and other dangerous schemes
 * Returns null for invalid/malicious URLs
 */
export function sanitizeUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== "string") return null;

  const trimmedUrl = url.trim();
  if (!trimmedUrl) return null;

  // Use DOMPurify to sanitize the URL first
  const purifiedUrl =
    typeof window !== "undefined"
      ? DOMPurify.sanitize(trimmedUrl, {
          ALLOWED_URI_REGEXP:
            /^(?:(?:https?|mailto|tel):|[^a-z]|[a-z+.-]+(?:[^a-z+.:-]|$))/i,
        })
      : trimmedUrl;

  if (!purifiedUrl) return null;

  // Blocked protocols - check FIRST before any parsing
  const dangerousProtocols = [
    "javascript:",
    "data:",
    "vbscript:",
    "file:",
    "blob:",
  ];

  const lowerUrl = purifiedUrl.toLowerCase();

  // Block dangerous protocols immediately
  for (const protocol of dangerousProtocols) {
    if (lowerUrl.startsWith(protocol)) {
      console.warn(`[Security] Blocked dangerous URL protocol: ${protocol}`);
      return null;
    }
  }

  // Block protocol-relative URLs that could be exploited
  if (purifiedUrl.startsWith("//")) {
    console.warn("[Security] Blocked protocol-relative URL");
    return null;
  }

  // Allowed protocols whitelist
  const allowedProtocols = ["http:", "https:", "mailto:", "tel:"];

  try {
    const parsed = new URL(purifiedUrl);

    // Verify protocol is in whitelist
    if (!allowedProtocols.includes(parsed.protocol.toLowerCase())) {
      console.warn(
        `[Security] Blocked URL with non-whitelisted protocol: ${parsed.protocol}`,
      );
      return null;
    }

    return parsed.href;
  } catch {
    // Handle relative URLs (starting with /)
    if (purifiedUrl.startsWith("/")) {
      // Ensure it's a proper path, not //evil.com
      if (purifiedUrl.startsWith("//")) {
        return null;
      }
      // Basic path validation
      if (/^\/(\w|-|\/|\.)*$/.test(purifiedUrl)) {
        return purifiedUrl;
      }
      return null;
    }

    // Try adding https:// for bare domains like "google.com"
    if (!purifiedUrl.includes("://")) {
      try {
        const withProtocol = new URL(`https://${purifiedUrl}`);
        return withProtocol.href;
      } catch {
        return null;
      }
    }

    return null;
  }
}

/**
 * Check if a URL is safe (for conditional rendering)
 */
export function isValidUrl(url: string | null | undefined): boolean {
  return sanitizeUrl(url) !== null;
}

export function formatTimeAgo(dateString: string) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.round((now.getTime() - date.getTime()) / 1000);
  const minutes = Math.round(seconds / 60);
  const hours = Math.round(minutes / 60);
  const days = Math.round(hours / 24);

  if (seconds < 60) return `${seconds}s ago`;
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  return `${days}d ago`;
}

/**
 * Get the application base URL consistently across all routes
 * Priority: NEXT_PUBLIC_APP_URL > request origin > RAILWAY_PUBLIC_DOMAIN > VERCEL_URL > localhost
 *
 * @param requestUrl - Optional request URL to extract origin from (for API routes)
 * @returns The application base URL without trailing slash
 */
export function getAppUrl(requestUrl?: string): string {
  // 1. First priority: explicitly set app URL
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }

  // 2. Second priority: extract from request (for API routes)
  if (requestUrl) {
    try {
      const url = new URL(requestUrl);
      return url.origin;
    } catch {
      // Invalid URL, continue to fallbacks
    }
  }

  // 3. Third priority: Railway public domain (for Railway deployments)
  if (process.env.RAILWAY_PUBLIC_DOMAIN) {
    return `https://${process.env.RAILWAY_PUBLIC_DOMAIN}`;
  }

  // 4. Fourth priority: Vercel URL (for legacy/preview deployments)
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL}`;
  }

  // 5. Last resort: localhost for development
  // In production, this should never be reached if env vars are set correctly
  if (process.env.NODE_ENV === "production") {
    console.warn(
      "[getAppUrl] No APP_URL configured in production! Using fallback.",
    );
  }

  return "http://localhost:5050";
}

/**
 * Format a number for display using the user's locale.
 * Use for counts, targets, and metrics so decimals/thousands match locale (e.g. 25,000.00 vs 25.000,00).
 *
 * @param value - Number to format
 * @param locale - BCP 47 locale (e.g. "en", "ar")
 * @param options - Optional Intl.NumberFormatOptions (defaults: max 2 fraction digits)
 * @returns Formatted string (e.g. "25,000" for en, "٢٥٬٠٠٠٫٥" for ar)
 * @example
 * formatLocaleNumber(25000, "en")   // => "25,000"
 * formatLocaleNumber(25000.5, "ar") // => "٢٥٬٠٠٠٫٥"
 */
export function formatLocaleNumber(
  value: number,
  locale: string,
  options?: Intl.NumberFormatOptions,
): string {
  // Guard against non-finite inputs
  if (!Number.isFinite(value)) {
    return "-";
  }

  try {
    return new Intl.NumberFormat(locale, {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
      ...options,
    }).format(value);
  } catch (error) {
    // Log locale formatting errors in development
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        `[formatLocaleNumber] Failed to format with locale "${locale}":`,
        error,
        `value: ${value}, options:`,
        options,
      );
    }
    // Fall back to 'en' if the provided locale is invalid (e.g., invalid BCP 47 format)
    return new Intl.NumberFormat("en", {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
      ...options,
    }).format(value);
  }
}
