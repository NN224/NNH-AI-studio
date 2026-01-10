"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { adminActivityLogs } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { desc, eq, and, gte, lte, like } from "drizzle-orm";
import { z } from "zod";

/**
 * Schema for listing activity logs
 */
const listActivityLogsSchema = z.object({
  page: z.number().int().positive().default(1),
  limit: z.number().int().positive().max(100).default(50),
  userId: z.string().uuid().optional(), // Filter by specific user
  action: z.string().optional(), // Filter by action type
  startDate: z.string().optional(), // ISO date string
  endDate: z.string().optional(), // ISO date string
});

/**
 * Get admin activity logs
 */
export const getActivityLogs = createSafeAction(
  listActivityLogsSchema,
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { page, limit, userId, action, startDate, endDate } = input;
    const offset = (page - 1) * limit;

    // Build where conditions
    const conditions = [];

    if (userId) {
      // Filter by resource (target user)
      conditions.push(eq(adminActivityLogs.resourceId, userId));
    }

    if (action) {
      conditions.push(eq(adminActivityLogs.action, action));
    }

    if (startDate) {
      conditions.push(gte(adminActivityLogs.createdAt, new Date(startDate)));
    }

    if (endDate) {
      conditions.push(lte(adminActivityLogs.createdAt, new Date(endDate)));
    }

    // Fetch logs
    const logs = await db
      .select()
      .from(adminActivityLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalResult = await db
      .select({ count: db.$count(adminActivityLogs) })
      .from(adminActivityLogs)
      .where(conditions.length > 0 ? and(...conditions) : undefined);

    const total = totalResult[0]?.count || 0;

    return {
      logs,
      total,
      page,
      limit,
    };
  },
);

/**
 * Get activity logs for a specific user
 */
export const getUserActivityLogs = createSafeAction(
  z.object({
    userId: z.string().uuid(),
    limit: z.number().int().positive().max(50).default(20),
  }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId, limit } = input;

    // Fetch recent logs for this user
    const logs = await db
      .select()
      .from(adminActivityLogs)
      .where(eq(adminActivityLogs.resourceId, userId))
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(limit);

    return { logs };
  },
);
