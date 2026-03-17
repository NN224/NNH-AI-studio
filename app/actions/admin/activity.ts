"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { adminActivityLogs } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { desc, eq } from "drizzle-orm";
import { z } from "zod";

export const getRecentAdminActivity = createSafeAction(
  z.object({
    limit: z.number().int().positive().max(20).default(10),
  }),
  async (input, ctx) => {
    const { user } = ctx;

    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const logs = await db
      .select()
      .from(adminActivityLogs)
      .orderBy(desc(adminActivityLogs.createdAt))
      .limit(input.limit);

    return { logs };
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
