import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Sanitize and validate URLs to prevent XSS attacks
 * Only allows http:, https:, and mailto: protocols
 * Returns null for invalid/malicious URLs
 */
export function sanitizeUrl(url: string | null | undefined): string | null {
  if (!url || typeof url !== 'string') return null;
  
  const trimmedUrl = url.trim();
  if (!trimmedUrl) return null;
  
  // Allowed protocols
  const allowedProtocols = ['http:', 'https:', 'mailto:', 'tel:'];
  
  try {
    const parsed = new URL(trimmedUrl);
    
    // Check protocol
    if (!allowedProtocols.includes(parsed.protocol)) {
      console.warn(`[Security] Blocked URL with unsafe protocol: ${parsed.protocol}`);
      return null;
    }
    
    // Block javascript: and data: URLs (extra safety)
    if (parsed.protocol === 'javascript:' || parsed.protocol === 'data:') {
      console.warn('[Security] Blocked javascript/data URL');
      return null;
    }
    
    return parsed.href;
  } catch {
    // If URL parsing fails, check if it's a relative URL or invalid
    // For relative URLs starting with /, allow them
    if (trimmedUrl.startsWith('/') && !trimmedUrl.startsWith('//')) {
      return trimmedUrl;
    }
    
    // Try adding https:// for URLs like "google.com"
    if (!trimmedUrl.includes('://') && !trimmedUrl.startsWith('javascript:')) {
      try {
        const withProtocol = new URL(`https://${trimmedUrl}`);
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
