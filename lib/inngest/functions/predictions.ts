/**
 * NNH AI Studio - Prediction Inngest Functions
 *
 * Background jobs for predictive intelligence:
 * 1. Daily metrics recording (midnight)
 * 2. Daily prediction generation (6 AM)
 * 3. Prediction evaluation (noon)
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { locations } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import {
  recordDailyMetrics,
  generatePredictions,
  evaluatePredictions,
} from "@/lib/ai/predictions";

/**
 * Record Historical Metrics
 * Runs daily at midnight to snapshot metrics for all locations
 */
export const recordHistoricalMetricsJob = inngest.createFunction(
  {
    id: "record-historical-metrics",
    name: "Predictions: Record Daily Metrics",
  },
  { cron: "0 0 * * *" }, // Midnight daily
  async ({ step }) => {
    // Get all locations
    const allLocations = await step.run("get-locations", async () => {
      return db.select({ id: locations.id, name: locations.locationName }).from(locations);
    });

    if (allLocations.length === 0) {
      return { status: "no_locations", recorded: 0 };
    }

    // Fan out to record metrics for each location
    const events = allLocations.map((location) => ({
      name: "app/predictions.record_metrics" as const,
      data: {
        locationId: location.id,
        locationName: location.name,
      },
    }));

    await step.sendEvent("fan-out-metrics", events);

    return {
      status: "scheduled",
      locationsCount: allLocations.length,
    };
  }
);

/**
 * Record metrics for a single location
 */
export const recordLocationMetrics = inngest.createFunction(
  {
    id: "record-location-metrics",
    name: "Predictions: Record Location Metrics",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
  },
  { event: "app/predictions.record_metrics" },
  async ({ event, step }) => {
    const { locationId, locationName } = event.data;

    const result = await step.run("record-metrics", async () => {
      return recordDailyMetrics(locationId);
    });

    return {
      status: "success",
      locationId,
      locationName,
      recorded: result.recorded,
      metrics: result.metrics,
    };
  }
);

/**
 * Generate Daily Predictions
 * Runs daily at 6 AM to generate predictions for all locations
 */
export const generateDailyPredictionsJob = inngest.createFunction(
  {
    id: "generate-daily-predictions",
    name: "Predictions: Generate Daily Predictions",
  },
  { cron: "0 6 * * *" }, // 6 AM daily
  async ({ step }) => {
    // Get all locations
    const allLocations = await step.run("get-locations", async () => {
      return db.select({ id: locations.id, name: locations.locationName }).from(locations);
    });

    if (allLocations.length === 0) {
      return { status: "no_locations", generated: 0 };
    }

    // Fan out to generate predictions for each location
    const events = allLocations.map((location) => ({
      name: "app/predictions.generate" as const,
      data: {
        locationId: location.id,
        locationName: location.name,
      },
    }));

    await step.sendEvent("fan-out-predictions", events);

    return {
      status: "scheduled",
      locationsCount: allLocations.length,
    };
  }
);

/**
 * Generate predictions for a single location
 */
export const generateLocationPredictions = inngest.createFunction(
  {
    id: "generate-location-predictions",
    name: "Predictions: Generate Location Predictions",
    concurrency: {
      limit: 3,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/predictions.generate" },
  async ({ event, step }) => {
    const { locationId, locationName } = event.data;

    const result = await step.run("generate-predictions", async () => {
      return generatePredictions(locationId);
    });

    return {
      status: "success",
      locationId,
      locationName,
      generated: result.generated,
      predictionTypes: result.predictions.map((p) => p.predictionType),
    };
  }
);

/**
 * Evaluate Matured Predictions
 * Runs daily at noon to check accuracy of predictions that have reached their target date
 */
export const evaluatePredictionsJob = inngest.createFunction(
  {
    id: "evaluate-predictions",
    name: "Predictions: Evaluate Matured Predictions",
  },
  { cron: "0 12 * * *" }, // Noon daily
  async ({ step }) => {
    const result = await step.run("evaluate-predictions", async () => {
      return evaluatePredictions();
    });

    return {
      status: "success",
      evaluated: result.evaluated,
      accurate: result.accurate,
      accuracyRate:
        result.evaluated > 0
          ? ((result.accurate / result.evaluated) * 100).toFixed(1) + "%"
          : "N/A",
    };
  }
);

/**
 * Manual trigger for prediction generation
 */
export const triggerPredictionGeneration = inngest.createFunction(
  {
    id: "trigger-prediction-generation",
    name: "Predictions: Manual Trigger",
  },
  { event: "app/predictions.trigger" },
  async ({ event, step }) => {
    const { locationId } = event.data;

    // Verify location exists
    const [location] = await step.run("verify-location", async () => {
      return db
        .select()
        .from(locations)
        .where(eq(locations.id, locationId))
        .limit(1);
    });

    if (!location) {
      return { status: "error", message: "Location not found" };
    }

    // Generate predictions
    const result = await step.run("generate-predictions", async () => {
      return generatePredictions(locationId);
    });

    return {
      status: "success",
      locationId,
      locationName: location.locationName,
      generated: result.generated,
      predictions: result.predictions.map((p) => ({
        type: p.predictionType,
        probability: p.probability,
        timeframe: p.timeframe,
      })),
    };
  }
);
