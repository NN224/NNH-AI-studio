// lib/ai/tools/types.ts
// Shared schemas, types, and helper functions for all agent tools

import { z } from "zod";

export const GetLocationHealthSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to get health metrics for"),
});

const _AuditProfileSchema = z.object({
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to audit for SEO and completeness"),
});

export const UpdateProfileFieldSchema = z.object({
  locationId: z.string().uuid().describe("The UUID of the location to update"),
  field: z
    .enum(["description", "phone", "websiteUrl", "socialProfiles"])
    .describe("The field to update"),
  value: z
    .union([
      z.string(),
      z.object({
        facebook: z.string().url().optional(),
        instagram: z.string().url().optional(),
        linkedin: z.string().url().optional(),
        twitter: z.string().url().optional(),
        youtube: z.string().url().optional(),
        tiktok: z.string().url().optional(),
        pinterest: z.string().url().optional(),
      }),
    ])
    .describe("The new value for the field"),
});

export const SearchReviewsSemanticallySchema = z.object({
  query: z
    .string()
    .min(3)
    .max(500)
    .describe("The search query to find semantically similar reviews"),
  locationId: z
    .string()
    .uuid()
    .describe("The UUID of the location to search reviews for"),
  limit: z
    .number()
    .int()
    .min(1)
    .max(20)
    .default(10)
    .optional()
    .describe("Maximum number of results to return"),
  minSimilarity: z
    .number()
    .min(0)
    .max(1)
    .default(0.5)
    .optional()
    .describe("Minimum similarity threshold"),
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
  limit: z
    .number()
    .int()
    .min(1)
    .max(50)
    .default(20)
    .optional()
    .describe("Maximum number of pending actions to return"),
  daysBack: z
    .number()
    .int()
    .min(1)
    .max(365)
    .default(90)
    .optional()
    .describe("Only include reviews from the last N days"),
});

export type GetLocationHealthInput = z.infer<typeof GetLocationHealthSchema>;
export type SearchReviewsSemanticallyInput = z.infer<
  typeof SearchReviewsSemanticallySchema
>;
export type GetUrgentAlertsInput = z.infer<typeof GetUrgentAlertsSchema>;
export type GetPendingActionsInput = z.infer<typeof GetPendingActionsSchema>;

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

export interface SemanticReviewMatch {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string;
  reviewDate: Date;
  similarity: number;
}

export interface SearchReviewsSemanticallyResult {
  success: boolean;
  query: string;
  locationId: string;
  results: SemanticReviewMatch[];
  count: number;
  message: string;
}

export interface UrgentAlert {
  type:
    | "negative_review"
    | "trending_issue"
    | "no_reply_24h"
    | "unreplied_review";
  severity: "high" | "medium" | "low";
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

