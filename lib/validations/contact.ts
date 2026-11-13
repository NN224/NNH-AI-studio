/** Shared by the contact form and its server action. */
export const CONTACT_SUBJECTS = [
  "general",
  "support",
  "billing",
  "enterprise",
  "feedback",
  "other",
] as const;

export type ContactSubject = (typeof CONTACT_SUBJECTS)[number];

/** Agency starts at 10 locations (see `lib/config/subscription-plans.ts`). */
export const AGENCY_LOCATION_RANGES = [
  "10-25",
  "26-50",
  "51-100",
  "100+",
] as const;

export type AgencyLocationRange = (typeof AGENCY_LOCATION_RANGES)[number];
