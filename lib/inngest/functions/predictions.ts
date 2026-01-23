import { inngest } from "@/lib/inngest/client";
import { db } from "@/lib/db";
import {
  generatePredictions,
  savePredictions,
} from "@/lib/services/prediction-service";

/**
 * Scheduled job to generate performance predictions
 * Runs every 3 days at 3 AM
 */
export const generatePredictionsJob = inngest.createFunction(
  {
    id: "generate-insight-predictions",
    name: "Generate Insight Predictions",
  },
  { cron: "0 3 */3 * *" }, // At 03:00 on every 3rd day-of-month
  async ({ step }) => {
    // 1. Get active locations
    const locations = await step.run("get-locations", async () => {
      return db.query.locations.findMany({
        columns: { id: true },
      });
    });

    if (!locations.length) {
      return { processed: 0, message: "No locations found" };
    }

    const results: Array<{
      locationId: string;
      viewsTrend: string;
      actionsTrend: string;
    }> = [];

    for (const location of locations) {
      const result = await step.run(`predict-${location.id}`, async () => {
        // Predict Views (14 days ahead)
        const viewsPred = await generatePredictions(location.id, "views", 14);
        if (viewsPred.predictions.length > 0) {
          await savePredictions(
            location.id,
            "views",
            viewsPred.predictions,
            viewsPred.warning,
            viewsPred.trainingCount,
          );
        }

        // Predict Actions (14 days ahead)
        const actionsPred = await generatePredictions(
          location.id,
          "actions",
          14,
        );
        if (actionsPred.predictions.length > 0) {
          await savePredictions(
            location.id,
            "actions",
            actionsPred.predictions,
            actionsPred.warning,
            actionsPred.trainingCount,
          );
        }

        return {
          locationId: location.id,
          viewsTrend: viewsPred.trend,
          actionsTrend: actionsPred.trend,
        };
      });

      results.push(result);
    }

    return { processed: locations.length, details: results };
  },
);
