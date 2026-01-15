// app/data/index.ts
// Central export point for all DAL (Data Access Layer) functions

// Overview exports
export {
  getDailyBriefData,
  getAiLearningStats,
  type DailyBriefData,
  type ReviewDraftData,
  type SuggestedPostData,
  type QuickStats,
  type AiLearningStats,
  type UserPreferenceData,
} from "./overview";

// Reviews exports (if they exist)
export type { ReviewsResult, ReviewsQueryOptions } from "./reviews";
export { getLocationReviews } from "./reviews";

// Locations exports (if they exist)
export { getLocations, getLocation } from "./locations";

// Settings exports (if they exist)
export { getLocationSettings } from "./settings";
