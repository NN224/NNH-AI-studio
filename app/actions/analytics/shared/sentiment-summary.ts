import type { SentimentSummary } from "./types";

export interface ReviewSentimentRow {
  starRating: number;
  reviewDate: Date | string;
  sentimentAnalysis?: {
    score?: number | null;
    label?: string | null;
  } | null | unknown;
}

export interface CalculateSentimentOptions {
  daysBack?: number;
  now?: Date;
  windowStart?: Date;
  windowEnd?: Date;
}

function parseSentimentAnalysis(data: unknown): {
  score: number | null;
  label: string | null;
} {
  if (typeof data !== "object" || data === null) {
    return { score: null, label: null };
  }
  const obj = data as Record<string, unknown>;
  const score =
    typeof obj.score === "number" && !isNaN(obj.score) ? obj.score : null;
  const label =
    typeof obj.label === "string" ? obj.label.toLowerCase().trim() : null;
  return { score, label };
}

/**
 * Pure calculation function for review sentiment summary.
 *
 * Classifies reviews:
 * - Uses sentimentAnalysis.label when present ('positive' | 'neutral' | 'negative')
 * - Falls back to starRating: >= 4 positive, 3 neutral, <= 2 negative
 *
 * avgSentiment: average of sentimentAnalysis.score where present, else null
 * sentimentTrend: avg star rating of newer half minus older half of the window
 *                 (null if either half has fewer than 3 reviews)
 */
export function calculateSentimentSummary(
  rows: ReviewSentimentRow[],
  options?: CalculateSentimentOptions,
): SentimentSummary {
  if (rows.length === 0) {
    return {
      totalReviews: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      avgSentiment: null,
      sentimentTrend: null,
    };
  }

  let positiveCount = 0;
  let neutralCount = 0;
  let negativeCount = 0;
  let scoreSum = 0;
  let scoreCount = 0;

  for (const row of rows) {
    const { score, label } = parseSentimentAnalysis(row.sentimentAnalysis);

    if (score !== null) {
      scoreSum += score;
      scoreCount++;
    }

    if (label === "positive") {
      positiveCount++;
    } else if (label === "negative") {
      negativeCount++;
    } else if (label === "neutral") {
      neutralCount++;
    } else if (row.starRating >= 4) {
      positiveCount++;
    } else if (row.starRating === 3) {
      neutralCount++;
    } else {
      negativeCount++;
    }
  }

  const avgSentiment =
    scoreCount > 0 ? Math.round((scoreSum / scoreCount) * 100) / 100 : null;

  // Determine window midpoint for trend calculation
  let midpoint: number | null = null;

  if (options?.windowStart && options?.windowEnd) {
    midpoint =
      (options.windowStart.getTime() + options.windowEnd.getTime()) / 2;
  } else if (options?.daysBack !== undefined) {
    const refNow = (options.now ?? new Date()).getTime();
    const windowStart = refNow - options.daysBack * 24 * 60 * 60 * 1000;
    midpoint = windowStart + (refNow - windowStart) / 2;
  } else if (rows.length >= 6) {
    const timestamps = rows
      .map((r) => new Date(r.reviewDate).getTime())
      .filter((t) => !isNaN(t));
    if (timestamps.length >= 6) {
      const minTime = Math.min(...timestamps);
      const maxTime = Math.max(...timestamps);
      if (minTime < maxTime) {
        midpoint = minTime + (maxTime - minTime) / 2;
      }
    }
  }

  let sentimentTrend: number | null = null;

  if (midpoint !== null) {
    const olderHalf: number[] = [];
    const newerHalf: number[] = [];

    for (const row of rows) {
      const time = new Date(row.reviewDate).getTime();
      if (isNaN(time)) continue;

      if (time >= midpoint) {
        newerHalf.push(row.starRating);
      } else {
        olderHalf.push(row.starRating);
      }
    }

    if (olderHalf.length >= 3 && newerHalf.length >= 3) {
      const olderAvg =
        olderHalf.reduce((sum, r) => sum + r, 0) / olderHalf.length;
      const newerAvg =
        newerHalf.reduce((sum, r) => sum + r, 0) / newerHalf.length;
      sentimentTrend = Math.round((newerAvg - olderAvg) * 100) / 100;
    }
  }

  return {
    totalReviews: rows.length,
    positiveCount,
    neutralCount,
    negativeCount,
    avgSentiment,
    sentimentTrend,
  };
}
