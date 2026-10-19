// lib/locations/review-link.ts
// Builds the direct write-review URL for a Google Business Profile location.

/**
 * Builds a direct Google review link from location metadata.
 *
 * Prefers `metadata.newReviewUri` when present and valid https, falling back
 * to the standard local/writereview URL with `metadata.placeId` when placeId
 * is a non-empty string. Returns null if neither can be constructed.
 */
export function buildReviewUrl(metadata: unknown): string | null {
  if (typeof metadata !== "object" || metadata === null) {
    return null;
  }

  const meta = metadata as Record<string, unknown>;

  if (typeof meta.newReviewUri === "string") {
    const uri = meta.newReviewUri.trim();
    try {
      const url = new URL(uri);
      if (url.protocol === "https:") {
        return uri;
      }
    } catch {
      // Not a valid URL, fall back to placeId
    }
  }

  if (typeof meta.placeId === "string") {
    const placeId = meta.placeId.trim();
    if (placeId.length > 0) {
      return `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`;
    }
  }

  return null;
}
