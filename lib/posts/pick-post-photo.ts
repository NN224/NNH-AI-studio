const POST_PHOTO_CATEGORIES = ["INTERIOR", "EXTERIOR", "ADDITIONAL", "COVER"];

/** The photo a post gets by default: first match in category order (never the logo). */
export function pickPostPhoto(
  rows: Array<{ category: string | null; url: string }>,
): string | null {
  for (const category of POST_PHOTO_CATEGORIES) {
    const hit = rows.find((r) => r.category === category);
    if (hit) return hit.url;
  }
  return null;
}
