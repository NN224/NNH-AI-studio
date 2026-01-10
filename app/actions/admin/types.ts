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
  details: z.any().optional(),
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
