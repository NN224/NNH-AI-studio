// lib/ai/tools/profile.ts
// Location profile and stats tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import {
  reviews,
  locations,
  posts,
  media,
  googleCategories,
} from "@/lib/db/schema";
import { eq, sql, and, gte, lt, max, ilike } from "drizzle-orm";
import { updateLocation } from "@/app/actions/locations";
import { revalidatePath } from "next/cache";
import {
  GetBusinessStatsSchema,
  GetLocationHealthSchema,
  UpdateLocationInfoSchema,
  type GetBusinessStatsInput,
  type GetBusinessStatsResult,
  type GetLocationHealthInput,
  type GetLocationHealthResult,
  type UpdateLocationInfoInput,
  type UpdateLocationInfoResult,
  formatCategoryDisplayName,
} from "./types";

export const profileTools = {
  /**
   * Tool 3: Get Business Stats
   * Retrieves high-level statistics for a location.
   */
  get_business_stats: tool({
    description: "Get high-level statistics for a location.",
    inputSchema: GetBusinessStatsSchema,
    execute: async (
      input: GetBusinessStatsInput,
    ): Promise<GetBusinessStatsResult> => {
      const { locationId } = input;

      const stats = await db
        .select({
          count: sql<number>`count(*)`,
          avgRating: sql<number>`avg(${reviews.starRating})`,
        })
        .from(reviews)
        .where(eq(reviews.locationId, locationId));

      const totalReviews = Number(stats[0]?.count || 0);
      const averageRating = Number(stats[0]?.avgRating || 0);

      return {
        success: true,
        totalReviews,
        averageRating: Math.round(averageRating * 10) / 10,
      };
    },
  }),

  /**
   * Tool 3a: Get Location Health Overview
   * Real-time business health metrics for General Manager
   */
  get_location_health: tool({
    description: `Get comprehensive health overview for a location. Essential for General Manager insights.
Returns real metrics from the database:
- Total reviews and average rating
- Unreplied reviews count
- Negative reviews needing attention
- Recent activity (last 7 days)
- Urgent issues and trends`,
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
            unrepliedCount: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false)::int`,
          })
          .from(reviews)
          .where(eq(reviews.locationId, locationId));

        const totalReviews = overallStats?.totalReviews || 0;
        const averageRating = Number(overallStats?.avgRating || 0);
        const unrepliedCount = overallStats?.unrepliedCount || 0;

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const [recentStats] = await db
          .select({ recentCount: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              gte(reviews.reviewDate, sevenDaysAgo),
            ),
          );

        const recentReviews = recentStats?.recentCount || 0;

        const [negativeStats] = await db
          .select({ count: sql<number>`count(*)::int` })
          .from(reviews)
          .where(
            and(
              eq(reviews.locationId, locationId),
              eq(reviews.isReplied, false),
              sql`${reviews.starRating} <= 2`,
            ),
          );

        const negativeUnreplied = negativeStats?.count || 0;

        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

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

        const positiveReviews = positiveStats?.count || 0;

        // Calculate rating trend
        const sixtyDaysAgo = new Date();
        sixtyDaysAgo.setDate(sixtyDaysAgo.getDate() - 60);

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

        const recentAvgRating = Number(recentAvg?.avg || 0);
        const previousAvgRating = Number(previousAvg?.avg || 0);

        let ratingTrend: "improving" | "declining" | "stable" = "stable";
        if (recentAvgRating > previousAvgRating + 0.2)
          ratingTrend = "improving";
        else if (recentAvgRating < previousAvgRating - 0.2)
          ratingTrend = "declining";

        const urgentIssues: Array<{
          type: string;
          message: string;
          severity: "high" | "medium" | "low";
        }> = [];

        if (negativeUnreplied > 0) {
          urgentIssues.push({
            type: "negative_unreplied",
            message: `${negativeUnreplied} negative review${negativeUnreplied > 1 ? "s" : ""} need${negativeUnreplied === 1 ? "s" : ""} immediate attention`,
            severity: negativeUnreplied >= 3 ? "high" : "medium",
          });
        }

        if (averageRating < 3.5 && totalReviews >= 10) {
          urgentIssues.push({
            type: "low_rating",
            message: `Overall rating is ${averageRating.toFixed(1)} - below recommended threshold`,
            severity: "high",
          });
        }

        if (ratingTrend === "declining") {
          urgentIssues.push({
            type: "declining_trend",
            message: "Rating has declined in the last 30 days",
            severity: "medium",
          });
        }

        if (unrepliedCount > 10) {
          urgentIssues.push({
            type: "many_unreplied",
            message: `${unrepliedCount} reviews awaiting replies`,
            severity: unrepliedCount > 20 ? "high" : "medium",
          });
        }

        let message = `Location Health: ${averageRating.toFixed(1)}⭐ avg (${totalReviews} total reviews)`;
        if (urgentIssues.length > 0) {
          message += `. ${urgentIssues.length} issue${urgentIssues.length > 1 ? "s" : ""} need attention.`;
        } else {
          message += `. Everything looks good! ✅`;
        }

        return {
          success: true,
          locationId,
          health: {
            totalReviews,
            averageRating: Math.round(averageRating * 10) / 10,
            unrepliedCount,
            recentReviews,
            negativeUnreplied,
            positiveReviews,
            ratingTrend,
          },
          urgentIssues,
          message,
        };
      } catch (error) {
        console.error("[get_location_health] Error:", error);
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
          message: `Failed to fetch location health: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4: Update Location Info (Preview)
   * Shows preview of changes before updating
   */
  update_location_info: tool({
    description: `⚠️ **REQUIRES USER APPROVAL** - Preview location info changes before updating.

**CRITICAL WORKFLOW:**
1. This tool ONLY shows a preview of changes
2. Ask user: "Should I update your Google Business Profile with these changes?"
3. Wait for explicit "yes", "confirm", "go ahead"
4. THEN call execute_location_update`,
    inputSchema: UpdateLocationInfoSchema,
    execute: async (
      input: UpdateLocationInfoInput,
    ): Promise<UpdateLocationInfoResult> => {
      const {
        locationId,
        description,
        phone,
        websiteUrl,
        primaryCategory,
        additionalCategories,
        regularHours,
      } = input;

      try {
        const previewData: Record<string, unknown> = {};
        const updatedFields: string[] = [];

        if (description !== undefined) {
          previewData.description = description;
          updatedFields.push("description");
        }
        if (phone !== undefined) {
          previewData.phone = phone;
          updatedFields.push("phone");
        }
        if (websiteUrl !== undefined) {
          previewData.websiteUrl = websiteUrl;
          updatedFields.push("websiteUrl");
        }
        if (regularHours !== undefined) {
          previewData.regularHours = regularHours;
          updatedFields.push("regularHours");
        }
        if (primaryCategory !== undefined) {
          previewData.primaryCategory = primaryCategory;
          updatedFields.push("primaryCategory");
        }
        if (additionalCategories !== undefined) {
          previewData.additionalCategories = additionalCategories.map(
            (cat) => ({
              displayName: formatCategoryDisplayName(cat),
              categoryId: cat,
            }),
          );
          updatedFields.push("additionalCategories");
        }

        return {
          success: true,
          locationId,
          updatedFields,
          message: `📋 **Preview of changes:**\n\n${updatedFields.map((f) => `- **${f}**: ${JSON.stringify(previewData[f])}`).join("\n")}\n\n**⚠️ To apply, say "yes", "confirm", or "go ahead"**`,
          preview: previewData,
          requiresConfirmation: true,
        };
      } catch (error) {
        console.error("[update_location_info] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed to preview: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4.1: Execute Location Update
   * Actually updates the location after user confirms
   */
  execute_location_update: tool({
    description: `⚠️ **THIS ACTUALLY UPDATES THE DATABASE**
ONLY use after user confirms the preview from update_location_info.`,
    inputSchema: UpdateLocationInfoSchema,
    execute: async (
      input: UpdateLocationInfoInput,
    ): Promise<UpdateLocationInfoResult> => {
      const {
        locationId,
        description,
        phone,
        websiteUrl,
        primaryCategory,
        additionalCategories,
        regularHours,
      } = input;

      try {
        const updateData: Record<string, unknown> = {};
        const updatedFields: string[] = [];

        if (description !== undefined) {
          updateData.description = description;
          updatedFields.push("description");
        }
        if (phone !== undefined) {
          updateData.phone = phone;
          updatedFields.push("phone");
        }
        if (websiteUrl !== undefined) {
          updateData.websiteUrl = websiteUrl;
          updatedFields.push("websiteUrl");
        }
        if (regularHours !== undefined) {
          updateData.regularHours = regularHours;
          updatedFields.push("regularHours");
        }

        if (primaryCategory !== undefined) {
          if (!primaryCategory.startsWith("categories/gcid:")) {
            throw new Error(
              `Invalid primaryCategory. Expected "categories/gcid:..." but received "${primaryCategory}".`,
            );
          }
          updateData.primaryCategory = primaryCategory;
          updateData.primaryCategoryId = primaryCategory;
          updatedFields.push("primaryCategory");
        }

        if (additionalCategories !== undefined) {
          const invalidCategories = additionalCategories.filter(
            (cat) => !cat.startsWith("categories/gcid:"),
          );
          if (invalidCategories.length > 0) {
            throw new Error(
              `Invalid additionalCategories. Each entry must start with "categories/gcid:".`,
            );
          }
          updateData.additionalCategories = additionalCategories.map((cat) => ({
            displayName: formatCategoryDisplayName(cat),
            categoryId: cat,
          }));
          updatedFields.push("additionalCategories");
        }

        const result = await updateLocation({ locationId, data: updateData });

        if (!result.success) {
          return {
            success: false,
            locationId,
            updatedFields: [],
            message: `Failed to update: ${result.error || "Unknown error"}`,
          };
        }

        revalidatePath(`/dashboard/locations/${locationId}/profile`);
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath("/dashboard/locations");

        return {
          success: true,
          locationId,
          updatedFields,
          message: `✅ Successfully updated ${updatedFields.join(", ")} in the database.`,
        };
      } catch (error) {
        console.error("[execute_location_update] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed to update: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 4.4: Search Google Categories
   * Search for valid Google Business Profile categories
   */
  search_google_categories: tool({
    description: `Search for valid Google Business Profile categories from the official database.
ALWAYS use this tool BEFORE setting primaryCategory or additionalCategories!`,
    inputSchema: z.object({
      query: z.string().min(1).max(256).describe("Search term for categories"),
      limit: z
        .number()
        .min(1)
        .max(20)
        .default(10)
        .optional()
        .describe("Max results"),
    }),
    execute: async (input) => {
      const { query, limit = 10 } = input;

      try {
        const categories = await db
          .select({
            name: googleCategories.name,
            displayName: googleCategories.displayName,
          })
          .from(googleCategories)
          .where(ilike(googleCategories.displayName, `%${query}%`))
          .limit(limit);

        return {
          success: true,
          query,
          categories,
          count: categories.length,
          message:
            categories.length > 0
              ? `Found ${categories.length} categories matching "${query}"`
              : `No categories found matching "${query}"`,
        };
      } catch (error) {
        console.error("[search_google_categories] Error:", error);
        return {
          success: false,
          message: `Failed to search categories: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
