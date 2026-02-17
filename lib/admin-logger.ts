/**
 * Admin Activity Logger
 *
 * Utility functions for logging admin actions to the activity log.
 */

import { db } from "@/lib/db";
import { adminActivityLogs } from "@/lib/db/schema";
import { logError } from "@/lib/logger";

export type AdminAction =
  | "user_viewed"
  | "user_suspended"
  | "user_reactivated"
  | "user_deleted"
  | "user_exported"
  | "bulk_suspend"
  | "bulk_delete"
  | "bulk_export"
  | "config_changed"
  | "alert_resolved"
  | "health_check"
  | "update_subscription"
  | "cancel_subscription";

export type ResourceType =
  | "user"
  | "location"
  | "subscription"
  | "system"
  | "alert";

interface LogAdminActivityParams {
  adminId: string;
  adminEmail: string;
  action: AdminAction;
  resourceType?: ResourceType;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Log an admin activity to the database
 */
export async function logAdminActivity(
  params: LogAdminActivityParams,
): Promise<void> {
  try {
    await db.insert(adminActivityLogs).values({
      adminId: params.adminId,
      adminEmail: params.adminEmail,
      action: params.action,
      resourceType: params.resourceType ?? null,
      resourceId: params.resourceId ?? null,
      details: params.details ?? null,
      ipAddress: params.ipAddress ?? null,
      userAgent: params.userAgent ?? null,
    });
  } catch (error) {
    // Log error but don't throw - activity logging should not break the main flow
    logError("Failed to log admin activity:", error);
  }
}

/**
 * Helper to format action details for common operations
 */
export function formatActionDetails(
  action: AdminAction,
  data: Record<string, unknown>,
): Record<string, unknown> {
  const timestamp = new Date().toISOString();

  switch (action) {
    case "user_suspended":
      return {
        reason: data.reason,
        duration: data.duration,
        suspendedUntil: data.suspendedUntil,
        timestamp,
      };

    case "user_deleted":
      return {
        reason: data.reason,
        hardDelete: data.deleteData,
        timestamp,
      };

    case "bulk_suspend":
    case "bulk_delete":
    case "bulk_export":
      return {
        count: data.count,
        userIds: data.userIds,
        reason: data.reason,
        timestamp,
      };

    case "user_exported":
      return {
        format: data.format,
        fields: data.fields,
        count: data.count,
        timestamp,
      };

    default:
      return {
        ...data,
        timestamp,
      };
  }
}
