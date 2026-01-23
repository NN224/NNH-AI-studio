// lib/ai/tools/types.ts
// Shared types and schemas for all agent tools

import { z } from "zod";

// ==================== ZOD SCHEMAS ====================

export const GetRecentReviewsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to fetch reviews for"),
});

export const GetBusinessStatsSchema = z.object({
  locationId: z.string().uuid().describe("The UUID of the location to analyze"),
});

export const GetLocationHealthSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to get health metrics for"),
});

export const BusinessHoursPeriodSchema = z.object({
  openDay: z
    .enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ])
    .describe("The day of the week when the business opens"),
  openTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be in HH:MM format (24-hour)")
    .describe("Opening time in 24-hour format (e.g., '09:00')"),
  closeDay: z
    .enum([
      "MONDAY",
      "TUESDAY",
      "WEDNESDAY",
      "THURSDAY",
      "FRIDAY",
      "SATURDAY",
      "SUNDAY",
    ])
    .describe("The day of the week when the business closes"),
  closeTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be in HH:MM format (24-hour)")
    .describe("Closing time in 24-hour format (e.g., '17:00')"),
});

export const RegularHoursSchema = z.object({
  periods: z
    .array(BusinessHoursPeriodSchema)
    .min(1)
    .max(14)
    .describe("Array of time periods when the business is open."),
});

export const UpdateLocationInfoSchema = z
  .object({
    locationId: z
      .string()
      .uuid()
      .describe("The UUID of the location to update"),
    description: z
      .string()
      .max(750)
      .optional()
      .describe("Business description text."),
    phone: z.string().optional().describe("Business phone number"),
    websiteUrl: z
      .string()
      .url()
      .optional()
      .describe("The business website URL"),
    primaryCategory: z
      .string()
      .optional()
      .describe("Primary business category"),
    additionalCategories: z
      .array(z.string())
      .optional()
      .describe("Additional category names"),
    regularHours: RegularHoursSchema.optional().describe(
      "Regular business hours.",
    ),
  })
  .refine(
    (data) => {
      return (
        data.description !== undefined ||
        data.phone !== undefined ||
        data.websiteUrl !== undefined ||
        data.primaryCategory !== undefined ||
        data.additionalCategories !== undefined ||
        data.regularHours !== undefined
      );
    },
    { message: "At least one field must be provided for update" },
  );

export const GetActivitySummarySchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to get activity summary for"),
});

export const GetUrgentAlertsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to check for urgent alerts"),
});

export const GetPendingActionsSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to check for pending actions"),
});

// ==================== INFERRED TYPES ====================

export type GetRecentReviewsInput = z.infer<typeof GetRecentReviewsSchema>;
export type GetBusinessStatsInput = z.infer<typeof GetBusinessStatsSchema>;
export type GetLocationHealthInput = z.infer<typeof GetLocationHealthSchema>;
export type UpdateLocationInfoInput = z.infer<typeof UpdateLocationInfoSchema>;
export type GetActivitySummaryInput = z.infer<typeof GetActivitySummarySchema>;
export type GetUrgentAlertsInput = z.infer<typeof GetUrgentAlertsSchema>;
export type GetPendingActionsInput = z.infer<typeof GetPendingActionsSchema>;
export type RegularHours = z.infer<typeof RegularHoursSchema>;

// ==================== TOOL RESULT TYPES ====================

export interface ReviewData {
  reviewerName: string | null;
  rating: number | null;
  comment: string | null;
  reply: string | null;
  date: Date | null;
  isReplied: boolean | null;
}

export interface GetRecentReviewsResult {
  success: boolean;
  locationId: string;
  reviews: ReviewData[];
  count: number;
}

export interface GetBusinessStatsResult {
  success: boolean;
  totalReviews: number;
  averageRating: number;
}

export interface GetLocationHealthResult {
  success: boolean;
  locationId: string;
  health: {
    totalReviews: number;
    averageRating: number;
    unrepliedCount: number;
    recentReviews: number;
    negativeUnreplied: number;
    positiveReviews: number;
    ratingTrend: "improving" | "declining" | "stable";
  };
  urgentIssues: Array<{
    type: string;
    message: string;
    severity: "high" | "medium" | "low";
  }>;
  message: string;
}

export interface UpdateLocationInfoResult {
  success: boolean;
  locationId: string;
  updatedFields: string[];
  message: string;
  preview?: Record<string, unknown>;
  requiresConfirmation?: boolean;
}

export interface ActivitySummaryResult {
  success: boolean;
  locationId: string;
  summary: {
    totalReviews: number;
    averageRating: number;
    newReviewsToday: number;
    newReviewsThisWeek: number;
    pendingReplies: number;
    recentPositive: number;
    recentNegative: number;
  };
  insights: string[];
  greeting: string;
}

export interface UrgentAlert {
  type: "negative_review" | "trending_issue" | "no_reply_24h";
  severity: "high" | "medium";
  message: string;
  reviewId?: string;
  reviewerName?: string;
  rating?: number;
  hoursAgo?: number;
}

export interface UrgentAlertsResult {
  success: boolean;
  locationId: string;
  alerts: UrgentAlert[];
  hasUrgentItems: boolean;
  message: string;
}

export interface PendingAction {
  type: "needs_reply" | "low_rating_unreplied";
  reviewId: string;
  reviewerName: string;
  rating: number;
  comment: string;
  daysSinceReview: number;
  priority: "high" | "medium" | "low";
}

export interface PendingActionsResult {
  success: boolean;
  locationId: string;
  actions: PendingAction[];
  totalPending: number;
  message: string;
}

// ==================== HELPER FUNCTIONS ====================

export function formatCategoryDisplayName(value: string): string {
  const cleanValue = value.replace("categories/gcid:", "");
  return cleanValue
    .split(/[:/ _-]+/)
    .filter(Boolean)
    .map(
      (word: string) =>
        word.charAt(0).toUpperCase() + word.slice(1).toLowerCase(),
    )
    .join(" ");
}
