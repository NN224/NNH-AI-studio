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
