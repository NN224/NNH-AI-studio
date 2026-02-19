// lib/ai/tools/profile.ts
// Profile and location management tools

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
  UpdateProfileFieldSchema,
  type GetBusinessStatsInput,
  type GetBusinessStatsResult,
  type GetLocationHealthInput,
  type GetLocationHealthResult,
  type UpdateLocationInfoInput,
  type UpdateLocationInfoResult,
  formatCategoryDisplayName,
} from "./types";
import { logError } from "@/lib/logger";

export const profileTools = {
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
      return {
        success: true,
        totalReviews: Number(
          stats[0]?.count !== null && stats[0]?.count !== undefined
            ? stats[0].count
            : 0,
        ),
        averageRating:
          Math.round(
            Number(
              stats[0]?.avgRating !== null && stats[0]?.avgRating !== undefined
                ? stats[0].avgRating
                : 0,
            ) * 10,
          ) / 10,
      };
    },
  }),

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
            unrepliedCount: sql<number>`count(*) FILTER (WHERE ${reviews.isReplied} = false)::int`,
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
              sql`${reviews.starRating} <= 2`,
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

  get_daily_briefing: tool({
    description: `Get a comprehensive daily briefing with reviews, posts, photos, profile score, and alerts.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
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

        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
        const [recentStats] = await db
          .select({
            recentCount: sql<number>`count(*)::int`,
            positiveCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} >= 4)::int`,
            negativeCount: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} <= 2)::int`,
          })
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
              sql`${reviews.starRating} <= 2`,
            ),
          );

        const [lastPostResult] = await db
          .select({
            lastDate: sql<Date | null>`COALESCE(MAX(${posts.publishedAt}), MAX(${posts.createdAt}))`,
          })
          .from(posts)
          .where(eq(posts.locationId, locationId));
        const [lastPhotoResult] = await db
          .select({ lastDate: max(media.createdAt) })
          .from(media)
          .where(eq(media.locationId, locationId));

        const daysSincePost = lastPostResult?.lastDate
          ? Math.floor(
              (Date.now() - new Date(lastPostResult.lastDate).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;
        const daysSincePhoto = lastPhotoResult?.lastDate
          ? Math.floor(
              (Date.now() - new Date(lastPhotoResult.lastDate).getTime()) /
                (1000 * 60 * 60 * 24),
            )
          : null;

        const [locationData] = await db
          .select({
            description: locations.description,
            phone: locations.phone,
            websiteUrl: locations.websiteUrl,
            regularHours: locations.regularHours,
            logoUrl: locations.logoUrl,
            coverUrl: locations.coverUrl,
            additionalCategories: locations.additionalCategories,
            socialProfiles: locations.socialProfiles,
          })
          .from(locations)
          .where(eq(locations.id, locationId));

        let profileScore = 0;
        const missingFields: string[] = [];
        if (locationData !== null && locationData !== undefined) {
          const desc = locationData.description ?? "";
          if (desc.length >= 100) profileScore += 20;
          else if (desc !== "") {
            profileScore += 10;
            missingFields.push("longer_description");
          } else missingFields.push("description");
          if ((locationData.phone ?? "") !== "") profileScore += 15;
          else missingFields.push("phone");
          if ((locationData.websiteUrl ?? "") !== "") profileScore += 15;
          else missingFields.push("website");
          if ((locationData.regularHours ?? "") !== "") profileScore += 15;
          else missingFields.push("business_hours");
          if ((locationData.logoUrl ?? "") !== "") profileScore += 10;
          else missingFields.push("logo");
          if ((locationData.coverUrl ?? "") !== "") profileScore += 10;
          else missingFields.push("cover_photo");
          const categories = locationData.additionalCategories as Array<{
            displayName: string;
          }> | null;
          if (
            categories !== null &&
            categories !== undefined &&
            categories.length >= 2
          )
            profileScore += 10;
          else missingFields.push("additional_categories");
          const social = locationData.socialProfiles as Record<
            string,
            string
          > | null;
          if (
            social !== null &&
            social !== undefined &&
            Object.values(social).some((v) => (v ?? "") !== "")
          )
            profileScore += 5;
          else missingFields.push("social_links");
        }

        const alerts: Array<{
          type: string;
          priority: "high" | "medium" | "low";
          message: string;
        }> = [];
        if ((negativeStats?.count || 0) > 0)
          alerts.push({
            type: "negative_review",
            priority: "high",
            message: `${negativeStats?.count} negative review(s) need reply`,
          });
        if (
          (overallStats?.unrepliedCount || 0) > 0 &&
          (negativeStats?.count || 0) === 0
        )
          alerts.push({
            type: "unreplied_review",
            priority: "medium",
            message: `${overallStats?.unrepliedCount} review(s) waiting for reply`,
          });
        if (
          daysSincePost === null ||
          daysSincePost === undefined ||
          daysSincePost > 6
        )
          alerts.push({
            type: "no_recent_post",
            priority:
              daysSincePost === null ||
              daysSincePost === undefined ||
              daysSincePost > 14
                ? "high"
                : "medium",
            message:
              daysSincePost !== null &&
              daysSincePost !== undefined &&
              !Number.isNaN(daysSincePost)
                ? `Last post ${daysSincePost} days ago`
                : "No posts yet",
          });
        if (
          daysSincePhoto === null ||
          daysSincePhoto === undefined ||
          daysSincePhoto > 14
        )
          alerts.push({
            type: "no_recent_photo",
            priority:
              daysSincePhoto === null ||
              daysSincePhoto === undefined ||
              daysSincePhoto > 30
                ? "high"
                : "medium",
            message:
              daysSincePhoto !== null &&
              daysSincePhoto !== undefined &&
              !Number.isNaN(daysSincePhoto)
                ? `Last photo ${daysSincePhoto} days ago`
                : "No photos yet",
          });
        if (profileScore < 70)
          alerts.push({
            type: "incomplete_profile",
            priority: profileScore < 50 ? "high" : "medium",
            message: `Profile ${profileScore}% complete`,
          });

        const hour = new Date().getHours();
        const greetingTime =
          hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

        return {
          success: true,
          locationId,
          greetingTime,
          reviewStats: {
            totalReviews: overallStats?.totalReviews || 0,
            averageRating:
              Math.round(Number(overallStats?.avgRating || 0) * 10) / 10,
            unrepliedCount: overallStats?.unrepliedCount || 0,
            negativeUnreplied: negativeStats?.count || 0,
            recentReviews: recentStats?.recentCount || 0,
            recentPositive: recentStats?.positiveCount || 0,
            recentNegative: recentStats?.negativeCount || 0,
          },
          postsStatus: {
            lastPostDate: lastPostResult?.lastDate,
            daysSincePost,
            needsPost: daysSincePost === null || daysSincePost > 6,
          },
          photosStatus: {
            lastPhotoDate: lastPhotoResult?.lastDate,
            daysSincePhoto,
            needsPhotos: daysSincePhoto === null || daysSincePhoto > 14,
          },
          profileStatus: {
            completenessScore: profileScore,
            missingFields,
            needsImprovement: profileScore < 70,
          },
          alerts,
          summary: {
            hasUrgentIssues: alerts.some((a) => a.priority === "high"),
            totalAlerts: alerts.length,
          },
        };
      } catch (error) {
        logError("[get_daily_briefing] Error:", error);
        return {
          success: false,
          locationId,
          error: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_location_info: tool({
    description: `Preview location info changes before updating. REQUIRES USER APPROVAL.`,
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
            (cat: string) => ({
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
          message: `Preview: ${updatedFields.join(", ")}. Say "yes" to apply.`,
          preview: previewData,
          requiresConfirmation: true,
        };
      } catch (error) {
        logError("[update_location_info] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  execute_location_update: tool({
    description: `Execute location update after user confirms. ACTUALLY UPDATES DATABASE.`,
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
          if (!primaryCategory.startsWith("categories/gcid:"))
            throw new Error(`Invalid primaryCategory format`);
          updateData.primaryCategory = primaryCategory;
          updateData.primaryCategoryId = primaryCategory;
          updatedFields.push("primaryCategory");
        }
        if (additionalCategories !== undefined) {
          const invalid = additionalCategories.filter(
            (cat: string) => !cat.startsWith("categories/gcid:"),
          );
          if (invalid.length > 0)
            throw new Error(`Invalid additionalCategories format`);
          updateData.additionalCategories = additionalCategories.map(
            (cat: string) => ({
              displayName: formatCategoryDisplayName(cat),
              categoryId: cat,
            }),
          );
          updatedFields.push("additionalCategories");
        }
        const result = await updateLocation({ locationId, data: updateData });
        if (!result.success)
          return {
            success: false,
            locationId,
            updatedFields: [],
            message: `Failed: ${(result.error ?? "") !== "" ? result.error : "Unknown error"}`,
          };
        revalidatePath(`/dashboard/locations/${locationId}/profile`);
        revalidatePath(`/dashboard/locations/${locationId}`);
        revalidatePath("/dashboard/locations");
        return {
          success: true,
          locationId,
          updatedFields,
          message: `Updated ${updatedFields.join(", ")} successfully.`,
        };
      } catch (error) {
        logError("[execute_location_update] Error:", error);
        return {
          success: false,
          locationId,
          updatedFields: [],
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  search_google_categories: tool({
    description: `Search for valid Google Business Profile categories.`,
    inputSchema: z.object({
      query: z.string().min(1).max(256),
      limit: z.number().min(1).max(20).default(10).optional(),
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
              ? `Found ${categories.length} categories`
              : `No categories found for "${query}"`,
        };
      } catch (error) {
        logError("[search_google_categories] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  update_profile_field: tool({
    description: `Update a single profile field (safer, granular approach).`,
    inputSchema: UpdateProfileFieldSchema,
    execute: async (input) => {
      const { locationId, field, value } = input;
      try {
        const updateData: Record<string, unknown> = { [field]: value };
        const result = await updateLocation({ locationId, data: updateData });
        if (!result.success)
          return {
            success: false,
            message: `Failed: ${(result.error ?? "") !== "" ? result.error : "Unknown error"}`,
          };
        revalidatePath(`/dashboard/locations/${locationId}/profile`);
        return {
          success: true,
          locationId,
          field,
          message: `Updated ${field} successfully.`,
        };
      } catch (error) {
        logError("[update_profile_field] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  audit_profile: tool({
    description: `Audit profile completeness and SEO readiness.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        const [locationData] = await db
          .select()
          .from(locations)
          .where(eq(locations.id, locationId));
        if (locationData === undefined)
          return { success: false, message: "Location not found" };

        let score = 0;
        const issues: string[] = [];
        const recommendations: string[] = [];

        if (
          (locationData.description ?? "") !== "" &&
          (locationData.description ?? "").length >= 100
        )
          score += 20;
        else {
          issues.push("Description missing or too short");
          recommendations.push("Add a detailed description (100+ chars)");
        }
        if ((locationData.phone ?? "") !== "") score += 15;
        else {
          issues.push("Phone missing");
          recommendations.push("Add phone number");
        }
        if ((locationData.websiteUrl ?? "") !== "") score += 15;
        else {
          issues.push("Website missing");
          recommendations.push("Add website URL");
        }
        if ((locationData.regularHours ?? "") !== "") score += 15;
        else {
          issues.push("Business hours missing");
          recommendations.push("Set business hours");
        }
        if ((locationData.logoUrl ?? "") !== "") score += 10;
        else {
          issues.push("Logo missing");
          recommendations.push("Upload a logo");
        }
        if ((locationData.coverUrl ?? "") !== "") score += 10;
        else {
          issues.push("Cover photo missing");
          recommendations.push("Upload a cover photo");
        }
        if (
          locationData.additionalCategories !== null &&
          locationData.additionalCategories !== undefined
        )
          score += 10;
        else recommendations.push("Add additional categories");
        if (
          locationData.socialProfiles !== null &&
          locationData.socialProfiles !== undefined
        )
          score += 5;
        else recommendations.push("Add social media links");

        return {
          success: true,
          locationId,
          score,
          issues,
          recommendations,
          status:
            score >= 80
              ? "excellent"
              : score >= 60
                ? "good"
                : score >= 40
                  ? "needs_work"
                  : "poor",
        };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_profile_data: tool({
    description: `Get complete profile data for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        const [locationData] = await db
          .select()
          .from(locations)
          .where(eq(locations.id, locationId));
        if (locationData === undefined)
          return { success: false, message: "Location not found" };
        return { success: true, locationId, profile: locationData };
      } catch (error) {
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
