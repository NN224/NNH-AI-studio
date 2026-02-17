import { db } from "@/lib/db";
import {
  systemHealthLogs,
  systemAlerts,
  adminActivityLogs,
} from "@/lib/db/schema";
import { desc, isNull } from "drizzle-orm";
import { logError } from "@/lib/logger";

/**
 * Log system health check
 */
export async function logHealthCheck(data: {
  checkType: string;
  status: "healthy" | "warning" | "critical";
  responseTime?: number;
  details?: Record<string, unknown>;
  errorMessage?: string;
}): Promise<void> {
  try {
    await db.insert(systemHealthLogs).values({
      checkType: data.checkType,
      status: data.status,
      responseTime: data.responseTime,
      details: data.details,
      errorMessage: data.errorMessage,
      checkedAt: new Date(),
    });
  } catch (error) {
    logError("[logHealthCheck] Error:", error);
  }
}

/**
 * Create system alert
 */
export async function createAlert(data: {
  severity: "info" | "warning" | "critical";
  component: string;
  message: string;
  details?: Record<string, unknown>;
}): Promise<typeof systemAlerts.$inferSelect | null> {
  try {
    const [alert] = await db
      .insert(systemAlerts)
      .values({
        severity: data.severity,
        component: data.component,
        message: data.message,
        details: data.details,
        createdAt: new Date(),
      })
      .returning();

    return alert;
  } catch (error) {
    logError("[createAlert] Error:", error);
    return null;
  }
}

/**
 * Get recent health logs
 */
export async function getRecentHealthLogs(
  limit = 50,
): Promise<(typeof systemHealthLogs.$inferSelect)[]> {
  return await db
    .select()
    .from(systemHealthLogs)
    .orderBy(desc(systemHealthLogs.checkedAt))
    .limit(limit);
}

/**
 * Get unresolved alerts
 */
export async function getUnresolvedAlerts(): Promise<
  (typeof systemAlerts.$inferSelect)[]
> {
  return await db
    .select()
    .from(systemAlerts)
    .where(isNull(systemAlerts.resolved))
    .orderBy(desc(systemAlerts.createdAt));
}

/**
 * Log admin activity
 */
export async function logAdminActivity(data: {
  adminId: string;
  adminEmail: string;
  action: string;
  resourceType?: string;
  resourceId?: string;
  details?: Record<string, unknown>;
  ipAddress?: string;
  userAgent?: string;
}): Promise<void> {
  try {
    await db.insert(adminActivityLogs).values({
      ...data,
      createdAt: new Date(),
    });
  } catch (error) {
    logError("[logAdminActivity] Error:", error);
  }
}
