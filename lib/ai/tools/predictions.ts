// lib/ai/tools/predictions.ts
// Prediction and risk assessment tools

import { z } from "zod";
import { tool } from "ai";
import { logError } from '@/lib/logger/newrelic';

export const predictionTools = {
  get_predictions: tool({
    description: `Get AI-generated predictions for the location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      limit: z.number().min(1).max(20).default(10).optional(),
    }),
    execute: async (input) => {
      const { locationId, limit = 10 } = input;
      try {
        const { getActivePredictions } = await import("../predictions");
        const predictions = await getActivePredictions(locationId);
        return {
          success: true,
          locationId,
          predictions: predictions.slice(0, limit),
          count: Math.min(predictions.length, limit),
        };
      } catch (error) {
        logError("[get_predictions] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_risk_assessment: tool({
    description: `Get risk assessment for the location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        const { getRiskAssessment } = await import("../predictions");
        const assessment = await getRiskAssessment(locationId);
        const riskEmoji: Record<string, string> = {
          low: "🟢",
          medium: "🟡",
          high: "🔴",
        };
        return {
          success: true,
          locationId,
          riskLevel: `${riskEmoji[assessment.overallRisk] || ""} ${assessment.overallRisk.toUpperCase()}`,
          factors: assessment.riskFactors,
          recommendations: assessment.recommendations,
        };
      } catch (error) {
        logError("[get_risk_assessment] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  dismiss_prediction: tool({
    description: `Dismiss a prediction as not relevant.`,
    inputSchema: z.object({
      predictionId: z.string().uuid(),
      userId: z
        .string()
        .uuid()
        .describe("The user ID dismissing the prediction"),
    }),
    execute: async (input) => {
      const { predictionId, userId } = input;
      try {
        const { dismissPrediction } = await import("../predictions");
        await dismissPrediction(predictionId, userId);
        return { success: true, predictionId, message: "Prediction dismissed" };
      } catch (error) {
        logError("[dismiss_prediction] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
