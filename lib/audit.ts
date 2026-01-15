// lib/audit.ts
// Audit logging for tracking important user actions
// Helps with debugging, compliance, and understanding user behavior

import { db } from "@/lib/db";
import { sql } from "drizzle-orm";

/**
 * Audit action types
 */
export type AuditAction =
  // Location actions
  | "location.update"
  | "location.delete"
  | "location.sync_to_google"
  | "location.autonomous_settings_changed"
  // Review actions
  | "review.reply"
  | "review.reply_edited"
  | "review.flagged"
  // Sync actions
  | "sync.triggered"
  | "sync.completed"
  | "sync.failed"
  // Account actions
  | "account.connected"
  | "account.disconnected"
  | "account.reconnected"
  // Settings actions
  | "settings.updated"
  | "settings.notification_preferences_changed";

/**
 * Audit log entry
 */
export interface AuditEntry {
  userId: string;
  action: AuditAction;
  resourceType: "location" | "review" | "account" | "settings" | "sync";
  resourceId?: string;
  resourceName?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}

/**
 * Log an audit entry
 *
 * This function is designed to be non-blocking and fault-tolerant.
 * If the database write fails, it will log to console and not throw.
 *
 * @param entry - The audit entry to log
 */
export async function logAudit(entry: AuditEntry): Promise<void> {
  const timestamp = new Date().toISOString();

  // Always log to console for debugging
  console.warn("[Audit]", {
    timestamp,
    ...entry,
  });

  // Try to persist to database
  try {
    // Using raw SQL for simplicity - can be replaced with proper table later
    // This inserts into a jsonb column in a simple audit_logs table
    await db.execute(sql`
      INSERT INTO audit_logs (
        id,
        user_id,
        action,
        resource_type,
        resource_id,
        resource_name,
        details,
        ip_address,
        user_agent,
        created_at
      ) VALUES (
        gen_random_uuid(),
        ${entry.userId},
        ${entry.action},
        ${entry.resourceType},
        ${entry.resourceId ?? null},
        ${entry.resourceName ?? null},
        ${entry.details ? JSON.stringify(entry.details) : null}::jsonb,
        ${entry.ipAddress ?? null},
        ${entry.userAgent ?? null},
        NOW()
      )
    `);
  } catch (error) {
    // Don't throw - audit logging should not break the main flow
    // The audit_logs table might not exist yet
    console.warn("[Audit] Failed to persist audit log:", error);
  }
}

/**
 * Create audit logger for a specific user session
 * Useful for actions within the same request context
 */
export function createAuditLogger(
  userId: string,
  context?: { ipAddress?: string; userAgent?: string },
) {
  return {
    log: (
      action: AuditAction,
      resourceType: AuditEntry["resourceType"],
      options?: {
        resourceId?: string;
        resourceName?: string;
        details?: Record<string, unknown>;
      },
    ) =>
      logAudit({
        userId,
        action,
        resourceType,
        resourceId: options?.resourceId,
        resourceName: options?.resourceName,
        details: options?.details,
        ipAddress: context?.ipAddress,
        userAgent: context?.userAgent,
      }),

    // Shorthand methods for common actions
    locationUpdated: (
      locationId: string,
      locationName: string,
      changes: Record<string, unknown>,
    ) =>
      logAudit({
        userId,
        action: "location.update",
        resourceType: "location",
        resourceId: locationId,
        resourceName: locationName,
        details: { changes },
        ...context,
      }),

    locationDeleted: (locationId: string, locationName: string) =>
      logAudit({
        userId,
        action: "location.delete",
        resourceType: "location",
        resourceId: locationId,
        resourceName: locationName,
        ...context,
      }),

    syncTriggered: (scope?: string) =>
      logAudit({
        userId,
        action: "sync.triggered",
        resourceType: "sync",
        details: { scope },
        ...context,
      }),

    reviewReplied: (reviewId: string, locationName: string) =>
      logAudit({
        userId,
        action: "review.reply",
        resourceType: "review",
        resourceId: reviewId,
        resourceName: locationName,
        ...context,
      }),
  };
}

/**
 * Get recent audit logs for a user (for display in settings/activity page)
 */
export async function getRecentAuditLogs(
  userId: string,
  limit: number = 50,
): Promise<AuditEntry[]> {
  try {
    const result = await db.execute(sql`
      SELECT
        user_id,
        action,
        resource_type,
        resource_id,
        resource_name,
        details,
        created_at
      FROM audit_logs
      WHERE user_id = ${userId}
      ORDER BY created_at DESC
      LIMIT ${limit}
    `);

    // Type assertion for the result
    const rows = result as unknown as Array<{
      user_id: string;
      action: AuditAction;
      resource_type: AuditEntry["resourceType"];
      resource_id: string | null;
      resource_name: string | null;
      details: Record<string, unknown> | null;
      created_at: string;
    }>;

    return rows.map((row) => ({
      userId: row.user_id,
      action: row.action,
      resourceType: row.resource_type,
      resourceId: row.resource_id ?? undefined,
      resourceName: row.resource_name ?? undefined,
      details: row.details ?? undefined,
    }));
  } catch {
    // Table might not exist
    return [];
  }
}
