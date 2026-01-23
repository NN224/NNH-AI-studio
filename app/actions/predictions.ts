"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { insightPredictions } from "@/lib/db/schema";
import { and, eq, gte } from "drizzle-orm";

const getPredictionsSchema = z.object({
  locationId: z.string().uuid(),
  metric: z.enum(["views", "actions"]),
});

export const getPredictions = createSafeAction(
  getPredictionsSchema,
  async (input, ctx) => {
    const { locationId, metric } = input;

    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Access denied");
    }

    // Only future predictions
    const todayStr = new Date().toISOString().split("T")[0];

    const predictions = await ctx.db
      .select()
      .from(insightPredictions)
      .where(
        and(
          eq(insightPredictions.locationId, locationId),
          eq(insightPredictions.metricName, metric),
          gte(insightPredictions.predictionDate, todayStr),
        ),
      )
      .orderBy(insightPredictions.predictionDate);

    return predictions;
  },
);
