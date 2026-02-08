/**
 * Shared TypeScript types for analytics
 * Only includes types currently in use
 */

// ============================================================================
// Sentiment Analytics Types
// ============================================================================

export interface SentimentSummary {
  totalReviews: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  avgSentiment: number | null;
  sentimentTrend: number | null;
}

export interface TopIssue {
  issueCategory: string;
  occurrenceCount: number;
  avgStarRating: number;
  sampleReviewId: string | null;
}

export interface WeeklyComparisonMetric {
  metricName: string;
  thisWeek: number | null;
  lastWeek: number | null;
  changePercent: number | null;
  changeDirection: "up" | "down" | "stable";
}

// ============================================================================
// Anomaly Detection Types
// ============================================================================

export interface RatingAnomaly {
  anomalyDate: Date;
  dailyRating: number;
  expectedRating: number;
  deviation: number;
  anomalyType: "rating_drop" | "rating_spike";
  severity: "critical" | "warning" | "info";
}

export interface VolumeAnomaly {
  anomalyDate: Date;
  reviewCount: number;
  expectedCount: number;
  deviationPercent: number;
  anomalyType: "review_surge" | "review_drop";
  severity: "critical" | "warning" | "info";
}

export interface NegativeCluster {
  clusterStart: Date;
  clusterEnd: Date;
  negativeCount: number;
  avgSentiment: number;
  reviewIds: string[];
}

export interface LocationInsights {
  sentimentSummary: SentimentSummary;
  weeklyComparison: WeeklyComparisonMetric[];
  topIssues: TopIssue[];
  ratingAnomalies: RatingAnomaly[];
  volumeAnomalies: VolumeAnomaly[];
  negativeClusters: NegativeCluster[];
}
