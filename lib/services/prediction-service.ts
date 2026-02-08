import { db } from "@/lib/db";
import { insightPredictions } from "@/lib/db/schema";
import { getLocationPerformance } from "@/lib/google/performance-service";
import { and, eq, gte } from "drizzle-orm";

interface DataPoint {
  date: Date;
  value: number;
}

/**
 * Simple linear regression (least squares)
 */
function linearRegression(data: DataPoint[]): {
  slope: number;
  intercept: number;
} {
  const n = data.length;
  if (n < 2) return { slope: 0, intercept: data[0]?.value ?? 0 };

  const firstDate = data[0].date.getTime();
  const points = data.map((d) => ({
    x: (d.date.getTime() - firstDate) / (1000 * 60 * 60 * 24),
    y: d.value,
  }));

  const sumX = points.reduce((sum, p) => sum + p.x, 0);
  const sumY = points.reduce((sum, p) => sum + p.y, 0);
  const sumXY = points.reduce((sum, p) => sum + p.x * p.y, 0);
  const sumXX = points.reduce((sum, p) => sum + p.x * p.x, 0);

  const denominator = n * sumXX - sumX * sumX;
  if (denominator === 0) return { slope: 0, intercept: points[0].y };

  const slope = (n * sumXY - sumX * sumY) / denominator;
  const intercept = (sumY - slope * sumX) / n;

  return { slope, intercept };
}

export type PredictionTrend = "up" | "down" | "stable";

export async function generatePredictions(
  locationId: string,
  metric: "views" | "actions",
  daysAhead: number = 7,
): Promise<{
  predictions: Array<{ date: Date; value: number; confidence: number }>;
  trend: PredictionTrend;
  warning?: string;
  trainingCount: number;
}> {
  const endDate = new Date();
  const startDate = new Date(endDate);
  startDate.setDate(startDate.getDate() - 30);

  const performance = await getLocationPerformance(
    locationId,
    startDate,
    endDate,
  );

  if (!performance.success || !performance.data?.dailyBreakdown) {
    return {
      predictions: [],
      trend: "stable",
      warning: "Insufficient data for predictions",
      trainingCount: 0,
    };
  }

  const daily = performance.data.dailyBreakdown;
  if (daily.length < 7) {
    return {
      predictions: [],
      trend: "stable",
      warning: "Insufficient data for predictions (need at least 7 days)",
      trainingCount: daily.length,
    };
  }

  const dataPoints: DataPoint[] = daily.map((day) => ({
    date: new Date(day.date),
    value: metric === "views" ? day.views.total : day.actions.total,
  }));

  const { slope, intercept } = linearRegression(dataPoints);

  const lastDate = dataPoints[dataPoints.length - 1].date;
  const firstTs = dataPoints[0].date.getTime();
  const lastX = (lastDate.getTime() - firstTs) / (1000 * 60 * 60 * 24);

  const predictions: Array<{ date: Date; value: number; confidence: number }> =
    [];
  for (let i = 1; i <= daysAhead; i++) {
    // Use immutable date calculation to avoid mutation issues
    const futureDate = new Date(lastDate.getTime() + i * 24 * 60 * 60 * 1000);
    const predictedValue = Math.max(
      0,
      Math.round(intercept + slope * (lastX + i)),
    );
    const confidence = Math.max(0.3, 0.9 - i * 0.05);
    predictions.push({ date: futureDate, value: predictedValue, confidence });
  }

  let trend: PredictionTrend = "stable";
  if (slope > 0.5) trend = "up";
  else if (slope < -0.5) trend = "down";

  let warning: string | undefined;
  if (trend === "down" && slope < -2) {
    warning = `Predicted significant decline in ${metric}. Consider taking action.`;
  }

  return { predictions, trend, warning, trainingCount: dataPoints.length };
}

export async function savePredictions(
  locationId: string,
  metric: string,
  predictions: Array<{ date: Date; value: number; confidence: number }>,
  warning?: string,
  trainingDataPoints?: number,
): Promise<void> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const todayStr = today.toISOString().slice(0, 10);

  await db
    .delete(insightPredictions)
    .where(
      and(
        eq(insightPredictions.locationId, locationId),
        eq(insightPredictions.metricName, metric),
        gte(insightPredictions.predictionDate, todayStr),
      ),
    );

  for (const pred of predictions) {
    const value = pred.value;
    const confidence = pred.confidence;
    const low = Math.max(0, Math.floor(value * (1 - (1 - confidence))));
    const high = Math.ceil(value * (1 + (1 - confidence)));

    await db.insert(insightPredictions).values({
      locationId,
      metricName: metric,
      predictionDate: pred.date.toISOString().slice(0, 10),
      predictedValue: value.toString(),
      confidenceIntervalLow: low.toString(),
      confidenceIntervalHigh: high.toString(),
      confidenceScore: confidence.toString(),
      modelType: "linear_regression",
      trainingDataPoints: trainingDataPoints ?? predictions.length,
      isWarning: Boolean(warning),
      warningMessage: warning,
      createdAt: new Date(),
    });
  }
}
