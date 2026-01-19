"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { insightEvents } from "@/lib/db/schema";
import { and, eq, gte, desc } from "drizzle-orm";

const getEventsSchema = z.object({
  locationId: z.string().uuid(),
  days: z.number().min(1).max(90).optional().default(30),
});

export const getInsightEvents = createSafeAction(
  getEventsSchema,
  async (input, ctx) => {
    const { locationId, days } = input;

    const isOwner = await ctx.helpers.verifyLocationOwnership(locationId);
    if (!isOwner) {
      throw new Error("Access denied");
    }

    const since = new Date();
    since.setDate(since.getDate() - days);

    const events = await ctx.db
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
