"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { competitorTracking, locations } from "@/lib/db/schema";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import {
  searchCompetitors,
  getCompetitorDetails,
  getCompetitorComparison,
} from "@/lib/services/competitor-service";

const searchCompetitorsSchema = z.object({
  locationId: z.string().uuid(),
  query: z.string().min(2),
});

const addCompetitorSchema = z.object({
  locationId: z.string().uuid(),
  placeId: z.string(),
  name: z.string(),
});

const removeCompetitorSchema = z.object({
  trackingId: z.string().uuid(),
  locationId: z.string().uuid(),
});

/**
 * Search for potential competitors
 */
export const searchForCompetitors = createSafeAction(
  searchCompetitorsSchema,
  async (input, ctx) => {
    const { locationId, query } = input;
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(locationId)) !== true) {
      throw new Error("Access denied");
    }

    // Get location coordinates
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, locationId),
    });

    if (
      location === undefined ||
      location === null ||
      (location.latitude ?? "").toString().trim() === "" ||
      (location.longitude ?? "").toString().trim() === ""
    ) {
      throw new Error("Location coordinates not available");
    }

    const results = await searchCompetitors(query, {
      lat: parseFloat(location.latitude as string),
      lng: parseFloat(location.longitude as string),
    });

    // Filter out your own business
    const filtered = results.filter(
      (place) => place.id !== (location.googleLocationId ?? ""),
    );

    return {
      success: true,
      competitors: filtered,
    };
  },
);

/**
 * Add a competitor to track
 */
export const addCompetitor = createSafeAction(
  addCompetitorSchema,
  async (input, ctx) => {
    const { locationId, placeId, name } = input;
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(locationId)) !== true) {
      throw new Error("Access denied");
    }

    // Check for existing
    const existing = await db
      .select()
      .from(competitorTracking)
      .where(
        and(
          eq(competitorTracking.locationId, locationId),
          eq(competitorTracking.competitorPlaceId, placeId),
        ),
      )
      .limit(1);

    if (existing.length > 0) {
      throw new Error("This competitor is already being tracked");
    }

    // Check limit
    const count = await db
      .select({ id: competitorTracking.id })
      .from(competitorTracking)
      .where(eq(competitorTracking.locationId, locationId));

    if (count.length >= 10) {
      throw new Error("Maximum 10 competitors. Please remove some first.");
    }

    // Get competitor details
    const details = await getCompetitorDetails(placeId);

    // Insert
    const [competitor] = await db
      .insert(competitorTracking)
      .values({
        locationId,
        competitorPlaceId: placeId,
        competitorName: name,
        currentRating:
          details?.rating !== undefined && details?.rating !== null
            ? details.rating.toString()
            : null,
        currentReviewCount: details?.userRatingCount ?? 0,
        lastCheckedAt: new Date(),
      })
      .returning();

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return {
      success: true,
      competitor,
    };
  },
);

/**
 * Remove a competitor
 */
export const removeCompetitor = createSafeAction(
  removeCompetitorSchema,
  async (input, ctx) => {
    const { trackingId, locationId } = input;
    const { db, helpers } = ctx;

    if ((await helpers.verifyLocationOwnership(locationId)) !== true) {
      throw new Error("Access denied");
    }

    const existing = await db
      .select({ id: competitorTracking.id })
      .from(competitorTracking)
      .where(
        and(
          eq(competitorTracking.id, trackingId),
          eq(competitorTracking.locationId, locationId),
        ),
      )
      .limit(1);

    if (existing.length === 0) {
      throw new Error("Competitor not found for this location");
    }

    await db
      .delete(competitorTracking)
      .where(
        and(
          eq(competitorTracking.id, trackingId),
          eq(competitorTracking.locationId, locationId),
        ),
      );

    revalidatePath(`/dashboard/locations/${locationId}/insights`);

    return { success: true };
  },
);

/**
 * Get competitor comparison data
 */
export const getCompetitors = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    if (!(await ctx.helpers.verifyLocationOwnership(input.locationId))) {
      throw new Error("Access denied");
    }

    const data = await getCompetitorComparison(input.locationId);
    return { success: true, data };
  },
);
