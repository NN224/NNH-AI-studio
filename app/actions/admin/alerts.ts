"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { systemAlerts } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { logAdminActivity } from "@/lib/db/admin-helpers";
import { resolveAlertSchema } from "./types";
import { eq, isNull, desc } from "drizzle-orm";

/**
 * Resolve alert
 */
export const resolveAlert = createSafeAction(
  resolveAlertSchema,
  async (input, ctx) => {
    const { user } = ctx;

    const email = user.email ?? "";
    if (email.trim() === "" || !isOwnerEmail(email)) {
      throw new Error("Unauthorized");
    }

    await db
      .update(systemAlerts)
      .set({ resolved: new Date() })
      .where(eq(systemAlerts.id, input.alertId));

    await logAdminActivity({
      adminId: user.id,
      adminEmail: email,
      action: "alert_resolved",
      resourceType: "alert",
      resourceId: input.alertId,
    });

    return { success: true };
  },
);

/**
 * Get unresolved alerts
 */
export const getUnresolvedAlerts = createSafeAction(
  z.object({}),
  async (input, ctx) => {
    const { user } = ctx;

    if ((user.email ?? "").trim() === "" || !isOwnerEmail(user.email ?? "")) {
      throw new Error("Unauthorized");
    }

    const alerts = await db
      .select()
      .from(systemAlerts)
      .where(isNull(systemAlerts.resolved))
      .orderBy(desc(systemAlerts.createdAt));

    return alerts;
  },
);
