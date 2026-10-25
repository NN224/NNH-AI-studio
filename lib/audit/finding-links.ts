// lib/audit/finding-links.ts
// Typed mapping from audit findings and categories to actionable destination routes.

type FindingPathSuffix =
  | "/profile#basic-info"
  | "/profile#hours"
  | "/profile#description"
  | "/profile#location"
  | "/profile#branding"
  | "/profile#social"
  | "/profile#attributes"
  | "/profile#photos"
  | "/reviews"
  | "/posts"
  | "/insights?tab=performance";

/**
 * Mapping from finding IDs or categories to destination paths.
 * Profile fields -> /dashboard/locations/{id}/profile#<section> (basic-info, hours, ...)
 * Attributes -> /dashboard/locations/{id}/profile#attributes
 * Reviews, unanswered replies, review acquisition -> /dashboard/locations/{id}/reviews
 * Photos -> /dashboard/locations/{id}/profile#photos; logo and cover -> profile#branding
 * Posts -> /dashboard/locations/{id}/posts
 * Performance / keywords -> /dashboard/locations/{id}/insights?tab=performance
 */
const FINDING_PATH_MAP: Readonly<Record<string, FindingPathSuffix>> = {
  // Profile fields (description, hours, phone, website, categories, social links)
  description: "/profile#description",
  "expand-description": "/profile#description",
  "add-description": "/profile#description",
  hours: "/profile#hours",
  "add-hours": "/profile#hours",
  "hours-set": "/profile#hours",
  hours_set: "/profile#hours",
  phone: "/profile#basic-info",
  "add-phone": "/profile#basic-info",
  website: "/profile#basic-info",
  websiteurl: "/profile#basic-info",
  "add-website": "/profile#basic-info",
  category: "/profile#basic-info",
  categories: "/profile#basic-info",
  primarycategory: "/profile#basic-info",
  additionalcategories: "/profile#basic-info",
  "add-category": "/profile#basic-info",
  "add-additional-categories": "/profile#basic-info",
  social: "/profile#social",
  "social-links": "/profile#social",
  social_links: "/profile#social",
  socialprofiles: "/profile#social",
  "connect-socials": "/profile#social",
  address: "/profile#location",
  "add-address": "/profile#location",
  "service-area": "/profile#location",
  "add-service-area": "/profile#location",
  "basic-info": "/profile#basic-info",

  // Attributes
  attributes: "/profile#attributes",
  attribute: "/profile#attributes",

  // Reviews & unanswered replies
  reviews: "/reviews",
  review: "/reviews",
  "review-count": "/reviews",
  review_count: "/reviews",
  "new-reviews-30d": "/reviews",
  new_reviews_30d: "/reviews",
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
  photos: "/profile#photos",
  photo: "/profile#photos",
  "photo-count": "/profile#photos",
  photo_count: "/profile#photos",
  "last-photo": "/profile#photos",
  last_photo: "/profile#photos",
  media: "/profile#photos",
  "add-logo": "/profile#branding",
  "add-cover": "/profile#branding",
  branding: "/profile#branding",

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
