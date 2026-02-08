/**
 * Analytics module - Barrel file
 * Re-exports only the analytics actions currently in use
 */

// Re-export essential types
export type {
  SentimentSummary,
  TopIssue,
  RatingAnomaly,
  VolumeAnomaly,
  NegativeCluster,
  LocationInsights,
  WeeklyComparisonMetric,
} from "./shared/types";

// Re-export sentiment analytics actions
export {
  getSentimentSummaryAction,
  getTopIssuesAction,
} from "./advanced/sentiment";

// Re-export anomaly detection actions
export {
  detectRatingAnomaliesAction,
  getLocationInsightsAction,
} from "./advanced/anomalies";
