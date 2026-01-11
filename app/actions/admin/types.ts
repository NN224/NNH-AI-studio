import { z } from "zod";

/**
 * Health Check Types
 */
export const healthCheckSchema = z.object({
  checkTypes: z
    .array(
      z.enum(["database", "google_api", "ai", "inngest", "supabase", "stripe"]),
    )
    .optional(),
});

export type HealthCheckInput = z.infer<typeof healthCheckSchema>;

export interface HealthCheckResult {
  component: string;
  status: "healthy" | "warning" | "critical";
  responseTime?: number;
  message: string;
  details?: Record<string, unknown>;
  lastChecked: Date;
}

export interface SystemHealthResponse {
  overall: "healthy" | "warning" | "critical";
  score: number;
  checks: HealthCheckResult[];
  timestamp: Date;
}

/**
 * Alert Types
 */
export const createAlertSchema = z.object({
  severity: z.enum(["info", "warning", "critical"]),
  component: z.string().min(1),
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional(),
});

export const resolveAlertSchema = z.object({
  alertId: z.string().uuid(),
});

export type CreateAlertInput = z.infer<typeof createAlertSchema>;
export type ResolveAlertInput = z.infer<typeof resolveAlertSchema>;

/**
 * User Management Types
 */
export const listUsersSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional(),
});

export const suspendUserSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  duration: z.number().positive().optional(), // in days
});

export const deleteUserSchema = z.object({
  userId: z.string().uuid(),
  reason: z.string().min(10),
  deleteData: z.boolean().default(false),
});

export const bulkSuspendUsersSchema = z.object({
  userIds: z
    .array(z.string().uuid())
    .min(1, "At least one user must be selected"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  duration: z.number().positive().optional(), // in days
});

export const bulkDeleteUsersSchema = z.object({
  userIds: z
    .array(z.string().uuid())
    .min(1, "At least one user must be selected"),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  deleteData: z.boolean().default(false),
});

export const exportUsersSchema = z.object({
  format: z.enum(["csv", "xlsx"]),
  fields: z.array(z.string()).min(1, "At least one field must be selected"),
  userIds: z.array(z.string().uuid()).optional(), // If provided, export only these users
  search: z.string().optional(),
  status: z.enum(["active", "suspended", "deleted"]).optional(),
});

export type ListUsersInput = z.infer<typeof listUsersSchema>;
export type SuspendUserInput = z.infer<typeof suspendUserSchema>;
export type DeleteUserInput = z.infer<typeof deleteUserSchema>;
export type BulkSuspendUsersInput = z.infer<typeof bulkSuspendUsersSchema>;
export type BulkDeleteUsersInput = z.infer<typeof bulkDeleteUsersSchema>;
export type ExportUsersInput = z.infer<typeof exportUsersSchema>;

/**
 * Revenue & Billing Types
 */
export const getRevenueStatsSchema = z.object({
  period: z.enum(["7d", "30d", "90d", "1y", "all"]).default("30d"),
});

export const listSubscriptionsSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(20),
  status: z
    .enum(["active", "canceled", "past_due", "trialing", "all"])
    .default("all"),
  tier: z.enum(["free", "starter", "pro", "agency", "all"]).default("all"),
  search: z.string().optional(),
});

export const getRevenueByPeriodSchema = z.object({
  startDate: z.string().datetime(),
  endDate: z.string().datetime(),
  groupBy: z.enum(["day", "week", "month"]).default("day"),
});

export type GetRevenueStatsInput = z.infer<typeof getRevenueStatsSchema>;
export type ListSubscriptionsInput = z.infer<typeof listSubscriptionsSchema>;
export type GetRevenueByPeriodInput = z.infer<typeof getRevenueByPeriodSchema>;

export interface RevenueStats {
  mrr: number;
  arr: number;
  totalRevenue: number;
  growthRate: number;
  activeSubscriptions: number;
  newSubscriptions: number;
  canceledSubscriptions: number;
  churnRate: number;
  averageRevenuePerUser: number;
}

export interface RevenueByPlan {
  tier: string;
  subscriptions: number;
  revenue: number;
  percentage: number;
}

export interface TopCustomer {
  profileId: string;
  email: string;
  fullName: string | null;
  tier: string;
  mrr: number;
  subscriptionStart: Date;
  status: string;
}

/**
 * Subscription Management Types
 */
export const getSubscriptionSchema = z.object({
  subscriptionId: z.string().uuid(),
});

export const updateSubscriptionSchema = z.object({
  subscriptionId: z.string().uuid(),
  tier: z.enum(["free", "starter", "pro", "agency"]).optional(),
  amount: z.number().positive().optional(),
  status: z.enum(["active", "canceled", "past_due", "trialing"]).optional(),
});

export const cancelSubscriptionSchema = z.object({
  subscriptionId: z.string().uuid(),
  reason: z.string().min(10, "Reason must be at least 10 characters"),
  immediate: z.boolean().default(false), // Cancel immediately or at period end
});

export type GetSubscriptionInput = z.infer<typeof getSubscriptionSchema>;
export type UpdateSubscriptionInput = z.infer<typeof updateSubscriptionSchema>;
export type CancelSubscriptionInput = z.infer<typeof cancelSubscriptionSchema>;
