/**
 * NNH AI Studio - Competitive Intelligence Inngest Functions
 *
 * Background jobs for competitor monitoring:
 * 1. Competitor sync scheduler (every 6 hours)
 * 2. Per-competitor sync
 * 3. Insights generation
 */

import { inngest } from "../client";
import { db } from "@/lib/db";
import { competitors, locations } from "@/lib/db/schema";
import { eq, and, sql } from "drizzle-orm";
import {
  getCompetitorsNeedingSync,
  updateCompetitorFromPlaces,
  recordCompetitorSyncError,
  generateCompetitiveInsights,
} from "@/lib/ai/competitive";
import { getPlaceDetails, isGooglePlacesConfigured } from "@/lib/ai/competitive/google-places";

/**
 * Competitor Sync Scheduler
 * Runs every 6 hours to sync all tracked competitors
 */
export const competitorSyncScheduler = inngest.createFunction(
  {
    id: "competitor-sync-scheduler",
    name: "Competitive: Sync Scheduler (6h)",
  },
  { cron: "0 */6 * * *" }, // Every 6 hours
  async ({ step }) => {
    // Check if Google Places API is configured
    const isConfigured = isGooglePlacesConfigured();
    if (!isConfigured) {
      return {
        status: "skipped",
        message: "Google Places API not configured",
      };
    }

    // Get competitors needing sync
    const competitorsToSync = await step.run("get-competitors", async () => {
      return getCompetitorsNeedingSync();
    });

    if (competitorsToSync.length === 0) {
      return {
        status: "no_competitors",
        message: "No competitors need syncing",
      };
    }

    // Fan out to sync each competitor
    const events = competitorsToSync.map((competitor) => ({
      name: "app/competitive.sync_competitor" as const,
      data: {
        competitorId: competitor.id,
        competitorName: competitor.name,
        locationId: competitor.locationId,
        googlePlaceId: competitor.googlePlaceId ?? undefined,
      },
    }));

    await step.sendEvent("fan-out-competitor-sync", events);

    return {
      status: "scheduled",
      competitorsCount: competitorsToSync.length,
    };
  }
);

/**
 * Sync a single competitor
 */
export const syncCompetitor = inngest.createFunction(
  {
    id: "sync-competitor",
    name: "Competitive: Sync Competitor",
    concurrency: {
      limit: 5,
      key: "event.data.locationId",
    },
    retries: 2,
  },
  { event: "app/competitive.sync_competitor" },
  async ({ event, step }) => {
    const { competitorId, competitorName, locationId, googlePlaceId } = event.data;

    // Skip if no Google Place ID
    if (!googlePlaceId) {
      return {
        status: "skipped",
        message: "No Google Place ID configured",
        competitorId,
        competitorName,
      };
    }

    // Fetch place details from Google
    const placeDetails = await step.run("fetch-place-details", async () => {
      return getPlaceDetails(googlePlaceId);
    });

    if (!placeDetails) {
      await step.run("record-error", async () => {
        await recordCompetitorSyncError(competitorId, "Failed to fetch place details");
      });

      return {
        status: "error",
        message: "Failed to fetch place details",
        competitorId,
        competitorName,
      };
    }

    // Update competitor and detect changes
    const result = await step.run("update-competitor", async () => {
      return updateCompetitorFromPlaces(competitorId, placeDetails);
    });

    // If significant changes detected, generate insights
    if (result.changes.length > 0) {
      await step.sendEvent("trigger-insights", {
        name: "app/competitive.generate_insights",
        data: {
          locationId,
          trigger: "competitor_change",
          competitorId,
        },
      });
    }

    return {
      status: "success",
      competitorId,
      competitorName,
      changesDetected: result.changes.length,
      changes: result.changes.map((c) => ({
        type: c.changeType,
        isOpportunity: c.isOpportunity,
        isThreat: c.isThreat,
      })),
    };
  }
);

/**
 * Generate competitive insights for a location
 */
export const generateInsights = inngest.createFunction(
  {
    id: "generate-competitive-insights",
    name: "Competitive: Generate Insights",
    concurrency: {
      limit: 2,
      key: "event.data.locationId",
    },
  },
  { event: "app/competitive.generate_insights" },
  async ({ event, step }) => {
    const { locationId, trigger } = event.data;

    // Generate insights
    const insights = await step.run("generate-insights", async () => {
      return generateCompetitiveInsights(locationId);
    });

    return {
      status: "success",
      locationId,
      trigger,
      insightsGenerated: insights.length,
      insights: insights.map((i) => ({
        type: i.insightType,
        title: i.title,
      })),
    };
  }
);

/**
 * Manual trigger for competitor sync
 */
export const triggerCompetitorSync = inngest.createFunction(
  {
    id: "trigger-competitor-sync",
    name: "Competitive: Manual Sync Trigger",
  },
  { event: "app/competitive.trigger_sync" },
  async ({ event, step }) => {
    const { locationId } = event.data;

    // Get location's competitors
    const locationCompetitors = await step.run("get-competitors", async () => {
      return db
        .select()
        .from(competitors)
        .where(
          and(
            eq(competitors.locationId, locationId),
            eq(competitors.isActive, true)
          )
        );
    });

    if (locationCompetitors.length === 0) {
      return {
        status: "no_competitors",
        message: "No competitors found for this location",
      };
    }

    // Fan out to sync each competitor
    const events = locationCompetitors.map((competitor) => ({
      name: "app/competitive.sync_competitor" as const,
      data: {
        competitorId: competitor.id,
        competitorName: competitor.name,
        locationId: competitor.locationId,
        googlePlaceId: competitor.googlePlaceId ?? undefined,
      },
    }));

    await step.sendEvent("trigger-competitor-sync", events);

    return {
      status: "scheduled",
      locationId,
      competitorsCount: locationCompetitors.length,
    };
  }
);

/**
 * Weekly insights generation for all locations
 */
export const weeklyInsightsGeneration = inngest.createFunction(
  {
    id: "weekly-insights-generation",
    name: "Competitive: Weekly Insights (Sunday)",
  },
  { cron: "0 8 * * 0" }, // Sundays at 8 AM
  async ({ step }) => {
    // Get all locations with competitors
    const locationsWithCompetitors = await step.run("get-locations", async () => {
      const result = await db
        .select({ locationId: competitors.locationId })
        .from(competitors)
        .where(eq(competitors.isActive, true))
        .groupBy(competitors.locationId);

      return result.map((r) => r.locationId);
    });

    if (locationsWithCompetitors.length === 0) {
      return {
        status: "no_locations",
        message: "No locations with competitors found",
      };
    }

    // Fan out to generate insights for each location
    const events = locationsWithCompetitors.map((locationId) => ({
      name: "app/competitive.generate_insights" as const,
      data: {
        locationId,
        trigger: "weekly_scheduled",
      },
    }));

    await step.sendEvent("fan-out-insights", events);

    return {
      status: "scheduled",
      locationsCount: locationsWithCompetitors.length,
    };
  }
);
