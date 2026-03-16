"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { scheduledReports } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const getSettingsSchema = z.object({
  locationId: z.string().uuid(),
});

const saveSettingsSchema = z.object({
  locationId: z.string().uuid(),
  isActive: z.boolean(),
  recipients: z.array(z.string().email()),
  frequency: z.enum(["weekly", "biweekly", "monthly"]),
});

export const getReportSettings = createSafeAction(
  getSettingsSchema,
  async (input, ctx) => {
    const { locationId } = input;

    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Access denied");
    }

    const [existing] = await ctx.db
      .select({
        isActive: scheduledReports.isActive,
        recipients: scheduledReports.recipients,
        frequency: scheduledReports.frequency,
      })
      .from(scheduledReports)
      .where(eq(scheduledReports.locationId, locationId))
      .limit(1);

    return (
      existing ?? {
        isActive: false,
        recipients: [],
        frequency: "weekly" as const,
      }
    );
  },
);

export const saveReportSettings = createSafeAction(
  saveSettingsSchema,
  async (input, ctx) => {
    const { locationId, isActive, recipients, frequency } = input;

    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Access denied");
    }

    // Upsert scheduled report for this location
    const existing = await ctx.db
      .select({ id: scheduledReports.id })
      .from(scheduledReports)
      .where(eq(scheduledReports.locationId, locationId))
      .limit(1);

    if (existing.length > 0) {
      await ctx.db
        .update(scheduledReports)
        .set({
          isActive,
          recipients,
          frequency,
          updatedAt: new Date(),
        })
        .where(eq(scheduledReports.id, existing[0].id));
    } else {
      await ctx.db.insert(scheduledReports).values({
        locationId,
        isActive,
        recipients,
        frequency,
        includeSections: {
          executiveSummary: true,
          performanceOverview: true,
          geoGrid: false,
          rankings: true,
          reviews: true,
          aiInsights: true,
          predictions: true,
          competitors: false,
        },
      });
    }

    return { success: true };
  },
);
