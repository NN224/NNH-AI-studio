/**
 * NNH AI Studio - Predictive Intelligence System
 *
 * Generates predictions for business metrics:
 * - Rating changes (drops/rises)
 * - Review volume trends
 * - Sentiment shifts
 * - Seasonal patterns
 */

import { db } from "@/lib/db";
import {
  predictions,
  historicalMetrics,
  reviews,
  type NewHistoricalMetric,
  type Prediction,
  type HistoricalMetric,
} from "@/lib/db/schema";
import { eq, and, desc, sql, avg, count } from "drizzle-orm";

// Types
export type PredictionType =
  | "rating_drop"
  | "rating_rise"
  | "review_surge"
  | "review_decline"
  | "negative_trend"
  | "positive_trend"
  | "seasonal_pattern";

export type MetricType =
  | "daily_rating"
  | "daily_reviews"
  | "sentiment_score"
  | "response_rate"
  | "response_time";

export type Timeframe = "7d" | "14d" | "30d" | "60d" | "90d";

interface PredictionFactor {
  factor: string;
  impact: number; // -1 to 1
  description: string;
}

interface SuggestedAction {
  action: string;
  priority: "high" | "medium" | "low";
  expectedImpact: string;
}

interface PredictionResult {
  type: PredictionType;
  predictedValue: number | null;
  currentValue: number;
  probability: number;
  timeframe: Timeframe;
  factors: PredictionFactor[];
  suggestedActions: SuggestedAction[];
}

// ==========================================
// Historical Metrics Functions
// ==========================================

/**
 * Record daily metrics for a location
 */
export async function recordDailyMetrics(locationId: string): Promise<{
  recorded: number;
  metrics: MetricType[];
}> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const metricsToRecord: NewHistoricalMetric[] = [];

  // 1. Daily rating average
  const ratingResult = await db
    .select({ avg: avg(reviews.starRating) })
    .from(reviews)
    .where(eq(reviews.locationId, locationId));

  if (ratingResult[0]?.avg) {
    metricsToRecord.push({
      locationId,
      metricType: "daily_rating",
      metricValue: Number(ratingResult[0].avg),
      recordedDate: today,
    });
  }

  // 2. Daily review count
  const yesterday = new Date(today);
  yesterday.setDate(yesterday.getDate() - 1);

  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds
  const reviewCountResult = await db
    .select({ count: count() })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.createdAt} >= ${yesterday.toISOString()}::timestamp`,
      ),
    );

  metricsToRecord.push({
    locationId,
    metricType: "daily_reviews",
    metricValue: reviewCountResult[0]?.count ?? 0,
    recordedDate: today,
  });

  // 3. Response rate (% of reviews with replies)
  const responseRateResult = await db
    .select({
      total: count(),
      replied: sql<number>`COUNT(CASE WHEN ${reviews.isReplied} = true THEN 1 END)`,
    })
    .from(reviews)
    .where(eq(reviews.locationId, locationId));

  const total = responseRateResult[0]?.total ?? 0;
  const replied = responseRateResult[0]?.replied ?? 0;
  const responseRate = total > 0 ? (replied / total) * 100 : 0;

  metricsToRecord.push({
    locationId,
    metricType: "response_rate",
    metricValue: responseRate,
    recordedDate: today,
  });

  // 4. Sentiment Score (average from reviews with sentiment analysis)
  const sentimentResult = await db
    .select({
      avgSentiment: sql<number>`AVG((${reviews.sentimentAnalysis}->>'score')::numeric)`,
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.sentimentAnalysis} IS NOT NULL`,
        sql`${reviews.sentimentAnalysis}->>'score' IS NOT NULL`,
      ),
    );

  if (sentimentResult[0]?.avgSentiment !== null) {
    metricsToRecord.push({
      locationId,
      metricType: "sentiment_score",
      metricValue: Number(sentimentResult[0].avgSentiment),
      recordedDate: today,
      breakdown: await getSentimentBreakdown(locationId),
    });
  }

  // Insert all metrics
  if (metricsToRecord.length > 0) {
    await db.insert(historicalMetrics).values(metricsToRecord);
  }

  return {
    recorded: metricsToRecord.length,
    metrics: metricsToRecord.map((m) => m.metricType as MetricType),
  };
}

/**
 * Get sentiment breakdown for a location
 */
async function getSentimentBreakdown(
  locationId: string,
): Promise<Record<string, number>> {
  const result = await db
    .select({
      positive: sql<number>`COUNT(CASE WHEN (${reviews.sentimentAnalysis}->>'score')::numeric > 0.3 THEN 1 END)`,
      neutral: sql<number>`COUNT(CASE WHEN (${reviews.sentimentAnalysis}->>'score')::numeric BETWEEN -0.3 AND 0.3 THEN 1 END)`,
      negative: sql<number>`COUNT(CASE WHEN (${reviews.sentimentAnalysis}->>'score')::numeric < -0.3 THEN 1 END)`,
    })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        sql`${reviews.sentimentAnalysis} IS NOT NULL`,
      ),
    );

  return {
    positive: Number(result[0]?.positive ?? 0),
    neutral: Number(result[0]?.neutral ?? 0),
    negative: Number(result[0]?.negative ?? 0),
  };
}

/**
 * Get historical metrics for analysis
 */
export async function getHistoricalMetrics(
  locationId: string,
  metricType: MetricType,
  days: number = 30,
): Promise<HistoricalMetric[]> {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);

  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds
  return db
    .select()
    .from(historicalMetrics)
    .where(
      and(
        eq(historicalMetrics.locationId, locationId),
        eq(historicalMetrics.metricType, metricType),
        sql`${historicalMetrics.recordedDate} >= ${startDate.toISOString()}::timestamp`,
      ),
    )
    .orderBy(desc(historicalMetrics.recordedDate));
}

// ==========================================
// Prediction Functions
// ==========================================

/**
 * Calculate trend from historical data
 */
function calculateTrend(values: number[]): {
  slope: number;
  direction: "up" | "down" | "stable";
  volatility: number;
} {
  if (values.length < 2) {
    return { slope: 0, direction: "stable", volatility: 0 };
  }

  // Simple linear regression
  const n = values.length;
  const sumX = (n * (n - 1)) / 2;
  const sumY = values.reduce((a, b) => a + b, 0);
  const sumXY = values.reduce((sum, y, x) => sum + x * y, 0);
  const sumX2 = (n * (n - 1) * (2 * n - 1)) / 6;

  const slope = (n * sumXY - sumX * sumY) / (n * sumX2 - sumX * sumX);

  // Calculate volatility (standard deviation)
  const mean = sumY / n;
  const variance =
    values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / n;
  const volatility = Math.sqrt(variance);

  return {
    slope,
    direction: slope > 0.01 ? "up" : slope < -0.01 ? "down" : "stable",
    volatility,
  };
}

/**
 * Generate rating prediction
 */
export async function predictRating(
  locationId: string,
  timeframe: Timeframe = "14d",
): Promise<PredictionResult | null> {
  const metrics = await getHistoricalMetrics(locationId, "daily_rating", 60);

  if (metrics.length < 7) {
    return null; // Not enough data
  }

  const values = metrics.map((m) => m.metricValue).reverse();
  const trend = calculateTrend(values);
  const currentValue = values[values.length - 1];

  const factors: PredictionFactor[] = [];
  let probability = 0.5;
  let predictedValue = currentValue;

  // Factor 1: Trend direction
  if (trend.direction === "down") {
    factors.push({
      factor: "Downward Trend",
      impact: -0.3,
      description: `Rating has been declining at ${Math.abs(trend.slope).toFixed(3)} points per day`,
    });
    probability += 0.2;
    predictedValue -= Math.abs(trend.slope) * parseInt(timeframe);
  } else if (trend.direction === "up") {
    factors.push({
      factor: "Upward Trend",
      impact: 0.3,
      description: `Rating has been improving at ${trend.slope.toFixed(3)} points per day`,
    });
    probability += 0.15;
    predictedValue += trend.slope * parseInt(timeframe);
  }

  // Factor 2: Volatility
  if (trend.volatility > 0.5) {
    factors.push({
      factor: "High Volatility",
      impact: -0.2,
      description: "Rating has been unstable, increasing uncertainty",
    });
    probability -= 0.1;
  }

  // Factor 3: Recent negative reviews
  const oneWeekAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const recentReviews = await db
    .select({ count: count() })
    .from(reviews)
    .where(
      and(
        eq(reviews.locationId, locationId),
        eq(reviews.priority, "urgent"),
        sql`${reviews.createdAt} >= ${oneWeekAgo.toISOString()}::timestamp`,
      ),
    );

  if ((recentReviews[0]?.count ?? 0) >= 3) {
    factors.push({
      factor: "Recent Negative Reviews",
      impact: -0.4,
      description: `${recentReviews[0]?.count} urgent priority reviews in the past week`,
    });
    probability += 0.15;
    predictedValue -= 0.1;
  }

  // Determine prediction type
  const predictionType: PredictionType =
    predictedValue < currentValue ? "rating_drop" : "rating_rise";

  // Generate suggested actions
  const suggestedActions: SuggestedAction[] = [];

  if (predictionType === "rating_drop") {
    suggestedActions.push({
      action: "Address urgent reviews within 24 hours",
      priority: "high",
      expectedImpact: "Prevent further rating decline",
    });
    suggestedActions.push({
      action: "Analyze recurring complaint patterns",
      priority: "medium",
      expectedImpact: "Identify root causes",
    });
  } else {
    suggestedActions.push({
      action: "Maintain current service quality",
      priority: "medium",
      expectedImpact: "Sustain positive momentum",
    });
  }

  return {
    type: predictionType,
    predictedValue: Math.max(1, Math.min(5, predictedValue)),
    currentValue,
    probability: Math.min(0.95, Math.max(0.1, probability)),
    timeframe,
    factors,
    suggestedActions,
  };
}

/**
 * Generate review volume prediction
 */
export async function predictReviewVolume(
  locationId: string,
  timeframe: Timeframe = "14d",
): Promise<PredictionResult | null> {
  const metrics = await getHistoricalMetrics(locationId, "daily_reviews", 60);

  if (metrics.length < 7) {
    return null;
  }

  const values = metrics.map((m) => m.metricValue).reverse();
  const trend = calculateTrend(values);
  const currentValue = values.reduce((a, b) => a + b, 0) / values.length;

  const factors: PredictionFactor[] = [];
  let probability = 0.5;
  let predictedDailyAvg = currentValue;

  // Analyze trend
  if (trend.direction === "up") {
    factors.push({
      factor: "Increasing Review Volume",
      impact: 0.3,
      description: "More customers are leaving reviews",
    });
    probability += 0.2;
    predictedDailyAvg += trend.slope * parseInt(timeframe);
  } else if (trend.direction === "down") {
    factors.push({
      factor: "Declining Review Volume",
      impact: -0.2,
      description: "Fewer customers are leaving reviews",
    });
    probability += 0.15;
  }

  const predictionType: PredictionType =
    predictedDailyAvg > currentValue * 1.5
      ? "review_surge"
      : predictedDailyAvg < currentValue * 0.5
        ? "review_decline"
        : "seasonal_pattern";

  const suggestedActions: SuggestedAction[] = [];

  if (predictionType === "review_surge") {
    suggestedActions.push({
      action: "Prepare response templates for increased volume",
      priority: "medium",
      expectedImpact: "Maintain fast response times",
    });
  } else if (predictionType === "review_decline") {
    suggestedActions.push({
      action: "Encourage satisfied customers to leave reviews",
      priority: "medium",
      expectedImpact: "Boost review volume",
    });
  }

  return {
    type: predictionType,
    predictedValue: Math.round(predictedDailyAvg * parseInt(timeframe)),
    currentValue: Math.round(currentValue * parseInt(timeframe)),
    probability: Math.min(0.9, Math.max(0.2, probability)),
    timeframe,
    factors,
    suggestedActions,
  };
}

/**
 * Generate sentiment trend prediction
 */
export async function predictSentimentTrend(
  locationId: string,
  timeframe: Timeframe = "14d",
): Promise<PredictionResult | null> {
  const metrics = await getHistoricalMetrics(locationId, "sentiment_score", 30);

  if (metrics.length < 7) {
    return null; // Not enough data
  }

  const values = metrics.map((m) => m.metricValue).reverse();
  const trend = calculateTrend(values);
  const currentValue = values[values.length - 1];

  const factors: PredictionFactor[] = [];
  let probability = 0.5;
  let predictedValue = currentValue;

  // Factor 1: Trend direction
  if (trend.direction === "down") {
    factors.push({
      factor: "Declining Sentiment",
      impact: -0.4,
      description: `Sentiment has been declining at ${Math.abs(trend.slope).toFixed(3)} points per day`,
    });
    probability += 0.25;
    predictedValue -= Math.abs(trend.slope) * parseInt(timeframe);
  } else if (trend.direction === "up") {
    factors.push({
      factor: "Improving Sentiment",
      impact: 0.4,
      description: `Sentiment has been improving at ${trend.slope.toFixed(3)} points per day`,
    });
    probability += 0.2;
    predictedValue += trend.slope * parseInt(timeframe);
  }

  // Factor 2: Recent sentiment breakdown
  const latestMetric = metrics[0];
  if (latestMetric?.breakdown) {
    const breakdown = latestMetric.breakdown as {
      positive: number;
      neutral: number;
      negative: number;
    };
    const total = breakdown.positive + breakdown.neutral + breakdown.negative;

    if (total > 0) {
      const negativeRatio = breakdown.negative / total;
      if (negativeRatio > 0.3) {
        factors.push({
          factor: "High Negative Review Ratio",
          impact: -0.3,
          description: `${Math.round(negativeRatio * 100)}% of reviews have negative sentiment`,
        });
        probability += 0.15;
      }
    }
  }

  // Factor 3: Volatility in sentiment
  if (trend.volatility > 0.3) {
    factors.push({
      factor: "Sentiment Volatility",
      impact: -0.2,
      description: "Customer sentiment has been inconsistent",
    });
    probability -= 0.1;
  }

  // Determine prediction type
  const predictionType: PredictionType =
    predictedValue < currentValue - 0.1 ? "negative_trend" : "positive_trend";

  // Generate suggested actions
  const suggestedActions: SuggestedAction[] = [];

  if (predictionType === "negative_trend") {
    suggestedActions.push({
      action: "Identify and address common complaints",
      priority: "high",
      expectedImpact: "Reverse negative sentiment trend",
    });
    suggestedActions.push({
      action: "Train staff on customer service improvements",
      priority: "medium",
      expectedImpact: "Improve customer experience",
    });
    suggestedActions.push({
      action: "Respond empathetically to negative reviews",
      priority: "high",
      expectedImpact: "Show customers you care",
    });
  } else {
    suggestedActions.push({
      action: "Maintain current service quality",
      priority: "medium",
      expectedImpact: "Sustain positive sentiment",
    });
    suggestedActions.push({
      action: "Encourage happy customers to share their experience",
      priority: "low",
      expectedImpact: "Amplify positive feedback",
    });
  }

  return {
    type: predictionType,
    predictedValue: Math.max(-1, Math.min(1, predictedValue)),
    currentValue,
    probability: Math.min(0.95, Math.max(0.1, probability)),
    timeframe,
    factors,
    suggestedActions,
  };
}

/**
 * Save prediction to database
 */
export async function savePrediction(
  locationId: string,
  result: PredictionResult,
): Promise<Prediction> {
  const targetDate = new Date();
  targetDate.setDate(targetDate.getDate() + parseInt(result.timeframe));

  const [prediction] = await db
    .insert(predictions)
    .values({
      locationId,
      predictionType: result.type,
      predictedValue: result.predictedValue,
      currentValue: result.currentValue,
      probability: result.probability,
      timeframe: result.timeframe,
      targetDate,
      factors: result.factors,
      suggestedActions: result.suggestedActions,
    })
    .returning();

  return prediction;
}

/**
 * Generate all predictions for a location
 */
export async function generatePredictions(locationId: string): Promise<{
  predictions: Prediction[];
  generated: number;
}> {
  const results: Prediction[] = [];

  // Generate rating prediction
  const ratingPrediction = await predictRating(locationId);
  if (ratingPrediction && ratingPrediction.probability > 0.3) {
    const saved = await savePrediction(locationId, ratingPrediction);
    results.push(saved);
  }

  // Generate volume prediction
  const volumePrediction = await predictReviewVolume(locationId);
  if (volumePrediction && volumePrediction.probability > 0.3) {
    const saved = await savePrediction(locationId, volumePrediction);
    results.push(saved);
  }

  // Generate sentiment trend prediction
  const sentimentPrediction = await predictSentimentTrend(locationId);
  if (sentimentPrediction && sentimentPrediction.probability > 0.3) {
    const saved = await savePrediction(locationId, sentimentPrediction);
    results.push(saved);
  }

  return {
    predictions: results,
    generated: results.length,
  };
}

/**
 * Get active predictions for a location
 */
export async function getActivePredictions(
  locationId: string,
): Promise<Prediction[]> {
  return db
    .select()
    .from(predictions)
    .where(
      and(
        eq(predictions.locationId, locationId),
        eq(predictions.isActive, true),
      ),
    )
    .orderBy(desc(predictions.createdAt));
}

/**
 * Evaluate matured predictions
 */
export async function evaluatePredictions(): Promise<{
  evaluated: number;
  accurate: number;
}> {
  const now = new Date();

  // Get predictions that have reached their target date
  // Use SQL template literals with ISO strings to avoid Date serialization issues
  // in Next.js standalone production builds
  const maturedPredictions = await db
    .select()
    .from(predictions)
    .where(
      and(
        eq(predictions.isActive, true),
        sql`${predictions.targetDate} <= ${now.toISOString()}::timestamp`,
        sql`${predictions.evaluatedAt} IS NULL`,
      ),
    );

  let accurate = 0;

  for (const prediction of maturedPredictions) {
    // Get actual value
    let actualValue: number | null = null;

    if (
      prediction.predictionType === "rating_drop" ||
      prediction.predictionType === "rating_rise"
    ) {
      const result = await db
        .select({ avg: avg(reviews.starRating) })
        .from(reviews)
        .where(eq(reviews.locationId, prediction.locationId));

      actualValue = result[0]?.avg ? Number(result[0].avg) : null;
    }

    if (actualValue !== null) {
      // Calculate accuracy
      const predicted =
        prediction.predictedValue ?? prediction.currentValue ?? actualValue;
      const accuracy = 1 - Math.abs(actualValue - predicted) / 5;
      const wasAccurate =
        (prediction.predictionType === "rating_drop" &&
          actualValue < prediction.currentValue!) ||
        (prediction.predictionType === "rating_rise" &&
          actualValue > prediction.currentValue!);

      if (wasAccurate) accurate++;

      // Update prediction
      await db
        .update(predictions)
        .set({
          actualValue,
          wasAccurate,
          accuracyScore: accuracy,
          evaluatedAt: now,
          isActive: false,
          updatedAt: now,
        })
        .where(eq(predictions.id, prediction.id));
    }
  }

  return {
    evaluated: maturedPredictions.length,
    accurate,
  };
}

/**
 * Dismiss a prediction
 */
export async function dismissPrediction(
  predictionId: string,
  userId: string,
): Promise<boolean> {
  await db
    .update(predictions)
    .set({
      isActive: false,
      dismissedAt: new Date(),
      dismissedBy: userId,
      updatedAt: new Date(),
    })
    .where(eq(predictions.id, predictionId));

  return true;
}

/**
 * Get risk assessment for a location
 */
export async function getRiskAssessment(locationId: string): Promise<{
  overallRisk: "low" | "medium" | "high";
  riskFactors: Array<{
    category: string;
    level: "low" | "medium" | "high";
    description: string;
  }>;
  recommendations: string[];
}> {
  const activePredictions = await getActivePredictions(locationId);
  const riskFactors: Array<{
    category: string;
    level: "low" | "medium" | "high";
    description: string;
  }> = [];
  const recommendations: string[] = [];

  let riskScore = 0;

  // Analyze predictions
  for (const prediction of activePredictions) {
    if (
      prediction.predictionType === "rating_drop" &&
      prediction.probability > 0.5
    ) {
      riskFactors.push({
        category: "Rating Risk",
        level: prediction.probability > 0.7 ? "high" : "medium",
        description: `${Math.round(prediction.probability * 100)}% chance of rating decline`,
      });
      riskScore += prediction.probability * 2;
      recommendations.push("Prioritize responding to negative reviews");
    }

    if (prediction.predictionType === "negative_trend") {
      riskFactors.push({
        category: "Sentiment Risk",
        level: "high",
        description: "Negative sentiment trend detected",
      });
      riskScore += 1.5;
      recommendations.push("Analyze and address recurring complaints");
    }
  }

  // Determine overall risk level
  let overallRisk: "low" | "medium" | "high" = "low";
  if (riskScore > 3) {
    overallRisk = "high";
  } else if (riskScore > 1.5) {
    overallRisk = "medium";
  }

  return {
    overallRisk,
    riskFactors,
    recommendations: [...new Set(recommendations)],
  };
}
