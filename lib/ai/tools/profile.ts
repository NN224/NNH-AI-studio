// lib/ai/tools/profile.ts
// Profile and location management tools

import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews } from "@/lib/db/schema";
import { eq, sql, and, gte, lt, or, isNull } from "drizzle-orm";
import {
  GetLocationHealthSchema,
  UpdateProfileFieldSchema,
  type GetLocationHealthInput,
  type GetLocationHealthResult,
} from "./types";
import { logError } from "@/lib/logger";

export const profileTools = {
  get_location_health: tool({
    description: `Get comprehensive health overview for a location including reviews, trends, and urgent issues.`,
    inputSchema: GetLocationHealthSchema,
    execute: async (
      input: GetLocationHealthInput,
    ): Promise<GetLocationHealthResult> => {
      const { locationId } = input;
      try {
        const [overallStats] = await db
          .select({
            totalReviews: sql<number>`count(*)::int`,
            avgRating: sql<number>`COALESCE(avg(${reviews.starRating}), 0)`,
            unrepliedCount: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false AND (${reviews.reply} IS NULL OR ${reviews.reply} = ''))::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

        const [recentStats] = await db
          .select({ recentCount: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sevenDaysAgo),
            ),
          );
        const [negativeStats] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
              sql`${reviews.starRating} <= 3`,
              or(isNull(reviews.reply), eq(reviews.reply, "")),
            ),
          );
        const [positiveStats] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, thirtyDaysAgo),
              sql`${reviews.starRating} >= 4`,
            ),
          );
        const [recentAvg] = await db
          .select({ avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, thirtyDaysAgo),
            ),
          );
        const [previousAvg] = await db
          .select({ avg: sql<number>`COALESCE(avg(${reviews.starRating}), 0)` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sixtyDaysAgo),
              lt(reviews.reviewDate, thirtyDaysAgo),
            ),
          );

        let ratingTrend: "improving" | "declining" | "stable" = "stable";
        if (Number(recentAvg?.avg || 0) > Number(previousAvg?.avg || 0) + 0.2)
          ratingTrend = "improving";
        else if (
          Number(recentAvg?.avg || 0) <
          Number(previousAvg?.avg || 0) - 0.2
        )
          ratingTrend = "declining";

        const urgentIssues: Array<{
          type: string;
          message: string;
          severity: "high" | "medium" | "low";
        }> = [];
        const negativeUnreplied = negativeStats?.count || 0;
        const averageRating = Number(overallStats?.avgRating || 0);
        const totalReviews = overallStats?.totalReviews || 0;
        const unrepliedCount = overallStats?.unrepliedCount || 0;

        if (negativeUnreplied > 0)
          urgentIssues.push({
            type: "negative_unreplied",
            message: `${negativeUnreplied} negative review(s) need attention`,
            severity: negativeUnreplied >= 3 ? "high" : "medium",
          });
        if (averageRating < 3.5 && totalReviews >= 10)
          urgentIssues.push({
            type: "low_rating",
            message: `Rating ${averageRating.toFixed(1)} below threshold`,
            severity: "high",
          });
        if (ratingTrend === "declining")
          urgentIssues.push({
            type: "declining_trend",
            message: "Rating declined in last 30 days",
            severity: "medium",
          });
        if (unrepliedCount > 10)
          urgentIssues.push({
            type: "many_unreplied",
            message: `${unrepliedCount} reviews awaiting replies`,
            severity: unrepliedCount > 20 ? "high" : "medium",
          });

        return {
          success: true,
          locationId,
          health: {
            totalReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            unrepliedCount,
            recentReviews: recentStats?.recentCount || 0,
            negativeUnreplied,
            positiveReviews: positiveStats?.count || 0,
            ratingTrend,
          },
          urgentIssues,
          message:
            urgentIssues.length > 0
              ? `${urgentIssues.length} issue(s) need attention`
              : "Everything looks good! ✅",
        };
      } catch (error) {
        logError("[get_location_health] Error:", error);
        return {
          success: false,
          locationId,
          health: {
            totalReviews: 0,
            averageRating: 0,
            unrepliedCount: 0,
            recentReviews: 0,
            negativeUnreplied: 0,
            positiveReviews: 0,
            ratingTrend: "stable",
          },
          urgentIssues: [],
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_profile_field: tool({
    description: `Preview a single profile field update before applying it. An approved change is published to Google immediately.`,
    inputSchema: UpdateProfileFieldSchema,
    execute: async (input) => {
      return {
        success: true,
        locationId: input.locationId,
        field: input.field,
        preview: {
          field: input.field,
          value: input.value,
        },
        message: `Preview ready for ${input.field}. Approve to apply this change.`,
        action: "execute_profile_field_update",
        confirmationData: input,
        requiresConfirmation: true,
      };
    },
  }),
};
