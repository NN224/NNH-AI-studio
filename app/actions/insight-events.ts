"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { insightEvents, locations, googleAccounts } from "@/lib/db/schema";
import { db } from "@/lib/db";
import { and, eq, gte, desc } from "drizzle-orm";

const getEventsSchema = z.object({
  locationId: z.string().uuid(),
  days: z.number().min(1).max(90).optional().default(30),
});

export const getInsightEvents = createSafeAction(
  getEventsSchema,
  async (input, ctx) => {
    const { locationId, days } = input;

    // Verify ownership through locations -> google_accounts
    const isOwner = await db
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

    if (isOwner.length === 0) {
      throw new Error("Access denied");
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const events = await db
      .select()
      .from(insightEvents)
      .where(
        and(
          eq(insightEvents.locationId, locationId),
          gte(insightEvents.eventDate, since),
        ),
      )
      .orderBy(desc(insightEvents.eventDate))
      .limit(50);

    return { success: true, events };
  },
);
