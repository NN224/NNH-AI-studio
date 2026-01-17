"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { scheduledReports, googleAccounts, locations } from "@/lib/db/schema";
import { and, eq } from "drizzle-orm";

const saveSettingsSchema = z.object({
  locationId: z.string().uuid(),
  isActive: z.boolean(),
  recipients: z.array(z.string().email()),
  frequency: z.enum(["weekly", "biweekly", "monthly"]),
});

export const saveReportSettings = createSafeAction(
  saveSettingsSchema,
  async (input, ctx) => {
    const { locationId, isActive, recipients, frequency } = input;

    // Verify ownership via location -> google_accounts
    const owned = await db
      .select({ id: locations.id })
      .from(locations)
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(locations.id, locationId),
          eq(googleAccounts.profileId, ctx.user.id),
        ),
      )
      .limit(1);

    if (owned.length === 0) {
      throw new Error("Access denied");
    }

    // Upsert scheduled report for this location
    const existing = await db
      .select({ id: scheduledReports.id })
      .from(scheduledReports)
      .where(eq(scheduledReports.locationId, locationId))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(scheduledReports)
        .set({
          isActive,
          recipients,
          frequency,
          updatedAt: new Date(),
        })
        .where(eq(scheduledReports.id, existing[0].id));
    } else {
      await db.insert(scheduledReports).values({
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
