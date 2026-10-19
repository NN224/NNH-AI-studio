// app/(dashboard)/dashboard/locations/[id]/audit/_lib/finding-links.ts
// Typed mapping from audit findings and categories to actionable destination routes.

export type FindingPathSuffix =
  | "/profile"
  | "/attributes"
  | "/reviews"
  | "/media"
  | "/posts"
  | "/insights?tab=performance"
  | "/audit#get-reviews";

/**
 * Mapping from finding IDs or categories to destination paths.
 * Profile fields -> /dashboard/locations/{id}/profile
 * Attributes -> /dashboard/locations/{id}/attributes
 * Reviews / unanswered replies -> /dashboard/locations/{id}/reviews
 * Review acquisition -> /dashboard/locations/{id}/audit#get-reviews
 * Photos -> /dashboard/locations/{id}/media
 * Posts -> /dashboard/locations/{id}/posts
 * Performance / keywords -> /dashboard/locations/{id}/insights?tab=performance
 */
export const FINDING_PATH_MAP: Readonly<Record<string, FindingPathSuffix>> = {
  // Profile fields (description, hours, phone, website, categories, social links)
  description: "/profile",
  "expand-description": "/profile",
  "add-description": "/profile",
  hours: "/profile",
  "add-hours": "/profile",
  "hours-set": "/profile",
  hours_set: "/profile",
  phone: "/profile",
  "add-phone": "/profile",
  website: "/profile",
  websiteurl: "/profile",
  "add-website": "/profile",
  category: "/profile",
  categories: "/profile",
  primarycategory: "/profile",
  additionalcategories: "/profile",
  "add-category": "/profile",
  "add-additional-categories": "/profile",
  social: "/profile",
  "social-links": "/profile",
  social_links: "/profile",
  socialprofiles: "/profile",
  "connect-socials": "/profile",
  address: "/profile",
  "add-address": "/profile",
  "service-area": "/profile",
  "add-service-area": "/profile",
  "basic-info": "/profile",

  // Attributes
  attributes: "/attributes",
  attribute: "/attributes",

  // Reviews & unanswered replies
  reviews: "/reviews",
  review: "/reviews",
  "review-count": "/audit#get-reviews",
  review_count: "/audit#get-reviews",
  "new-reviews-30d": "/audit#get-reviews",
  new_reviews_30d: "/audit#get-reviews",
  "negative-unreplied": "/reviews",
  negative_unreplied: "/reviews",
  "unreplied-reviews": "/reviews",
  unreplied_reviews: "/reviews",
  "unanswered-replies": "/reviews",
  unanswered_replies: "/reviews",
  "average-rating": "/reviews",
  average_rating: "/reviews",
  "negative-reviews": "/reviews",
  negative_reviews: "/reviews",

  // Photos
  photos: "/media",
  photo: "/media",
  "photo-count": "/media",
  photo_count: "/media",
  "last-photo": "/media",
  last_photo: "/media",
  media: "/media",
  "add-logo": "/media",
  "add-cover": "/media",
  branding: "/media",

  // Posts
  posts: "/posts",
  post: "/posts",
  "last-post": "/posts",
  last_post: "/posts",

  // Performance / keywords
  performance: "/insights?tab=performance",
  keywords: "/insights?tab=performance",
  keyword: "/insights?tab=performance",
  "views-trend": "/insights?tab=performance",
  views_trend: "/insights?tab=performance",
};

/**
 * Returns the full action href for a finding id or category if a mapping exists, or null.
 */
export function getFindingActionHref(
  idOrCategory: string | null | undefined,
  locationId: string,
): string | null {
  if (
    idOrCategory === null ||
    idOrCategory === undefined ||
    idOrCategory.trim() === "" ||
    locationId.trim() === ""
  ) {
    return null;
  }

  const normalized = idOrCategory.trim().toLowerCase();
  const suffix = FINDING_PATH_MAP[normalized];
  if (suffix === undefined) {
    return null;
  }

  return `/dashboard/locations/${encodeURIComponent(locationId)}${suffix}`;
}

export interface ResolveFindingActionHrefParams {
  id?: string | null;
  category?: string | null;
  field?: string | null;
  locationId: string;
}

/**
 * Resolves an action link by checking id, then field, then category.
 */
export function resolveFindingActionHref({
  id,
  category,
  field,
  locationId,
}: ResolveFindingActionHrefParams): string | null {
  if (id !== null && id !== undefined) {
    const href = getFindingActionHref(id, locationId);
    if (href !== null) return href;
  }
  if (field !== null && field !== undefined) {
    const href = getFindingActionHref(field, locationId);
    if (href !== null) return href;
  }
  if (category !== null && category !== undefined) {
    const href = getFindingActionHref(category, locationId);
    if (href !== null) return href;
  }
  return null;
}
