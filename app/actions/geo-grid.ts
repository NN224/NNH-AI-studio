// app/actions/geo-grid.ts
"use server";

// Server Actions for Geo-Grid Rank Tracking
// Provides type-safe actions for managing geo-grid configurations and results

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { eq, and, desc } from "drizzle-orm";
import {
  geoGridConfigs,
  geoGridResults,
  keywords,
  locations,
  googleAccounts,
} from "@/lib/db/schema";
import {
  runGeoGridCheck,
  setupGeoGrid,
  getLatestGeoGridResult,
  getGeoGridHistory,
  generateGridPoints,
  type GeoGridCheckResult,
  type GridPoint,
  type GridPointResult,
  GRID_SIZES,
} from "@/lib/seo/geo-grid-service";
import { revalidatePath } from "next/cache";

// ============================================================================
// SCHEMAS
// ============================================================================

const setupGeoGridSchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
  gridSize: z
    .number()
    .refine((n) => [3, 5, 7].includes(n), "Grid size must be 3, 5, or 7")
    .default(5),
  radiusKm: z.number().min(1).max(50).default(5),
  centerLat: z.number().min(-90).max(90),
  centerLng: z.number().min(-180).max(180),
  checkFrequency: z.enum(["daily", "twice_weekly", "weekly"]).default("weekly"),
});

const runGeoGridCheckSchema = z.object({
  configId: z.string().uuid("Invalid config ID"),
});

const getGeoGridResultsSchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
});

const getGeoGridHistorySchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
  limit: z.number().min(1).max(50).default(10),
});

const previewGridSchema = z.object({
  centerLat: z.number().min(-90).max(90),
  centerLng: z.number().min(-180).max(180),
  gridSize: z
    .number()
    .refine((n) => [3, 5, 7].includes(n), "Grid size must be 3, 5, or 7")
    .default(5),
  radiusKm: z.number().min(1).max(50).default(5),
});

const getGeoGridConfigSchema = z.object({
  keywordId: z.string().uuid("Invalid keyword ID"),
});

const deleteGeoGridConfigSchema = z.object({
  configId: z.string().uuid("Invalid config ID"),
});

// ============================================================================
// TYPES
// ============================================================================

export interface GeoGridConfig {
  id: string;
  keywordId: string;
  gridSize: number;
  radiusKm: number;
  centerLat: number;
  centerLng: number;
  checkFrequency: string;
  isActive: boolean;
  nextCheckAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface GeoGridResultSummary {
  id: string;
  configId: string;
  gridSize: number;
  totalPoints: number;
  coverageScore: number;
  avgRank: number | null;
  top3Percentage: number;
  top10Percentage: number;
  coverageChange: number | null;
  checkedAt: string;
}

export interface GeoGridDetailedResult {
  id: string;
  configId: string;
  gridSize: number;
  totalPoints: number;
  points: GridPointResult[];
  stats: {
    avgRank: number | null;
    medianRank: number | null;
    bestRank: number | null;
    worstRank: number | null;
    top3Count: number;
    top3Percentage: number;
    top10Count: number;
    top10Percentage: number;
    notRankingCount: number;
    coverageScore: number;
  };
  comparison: {
    prevCoverageScore: number;
    coverageChange: number;
    rankImprovedCount: number;
    rankDeclinedCount: number;
  } | null;
  checkedAt: string;
}

// ============================================================================
// ACTIONS
// ============================================================================

/**
 * Setup geo-grid tracking for a keyword
 * Creates or updates the configuration
 */
export const setupGeoGridAction = createSafeAction(
  setupGeoGridSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify user owns this keyword through location chain
    const keyword = await db
      .select({
        id: keywords.id,
        locationId: keywords.locationId,
      })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(keywords.id, input.keywordId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!keyword.length) {
      throw new Error("Keyword not found or access denied");
    }

    // Setup or update config
    const config = await setupGeoGrid(input.keywordId, {
      gridSize: input.gridSize as 3 | 5 | 7,
      radiusKm: input.radiusKm,
      centerLat: input.centerLat,
      centerLng: input.centerLng,
      checkFrequency: input.checkFrequency,
    });

    revalidatePath(`/dashboard/locations/${keyword[0].locationId}/insights`);

    return {
      id: config.id,
      keywordId: config.keywordId,
      gridSize: config.gridSize,
      radiusKm: Number(config.radiusKm),
      centerLat: Number(config.centerLat),
      centerLng: Number(config.centerLng),
      checkFrequency: config.checkFrequency,
      isActive: config.isActive,
      nextCheckAt: config.nextCheckAt?.toISOString() || null,
      createdAt: config.createdAt.toISOString(),
      updatedAt: config.updatedAt.toISOString(),
    } as GeoGridConfig;
  },
);

/**
 * Run a geo-grid check manually
 * Returns the full check result
 */
export const runGeoGridCheckAction = createSafeAction(
  runGeoGridCheckSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify user owns this config
    const config = await db
      .select({
        configId: geoGridConfigs.id,
        keywordId: geoGridConfigs.keywordId,
        locationId: keywords.locationId,
      })
      .from(geoGridConfigs)
      .innerJoin(keywords, eq(geoGridConfigs.keywordId, keywords.id))
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(geoGridConfigs.id, input.configId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!config.length) {
      throw new Error("Config not found or access denied");
    }

    // Run the check
    const result = await runGeoGridCheck(input.configId);

    if (!result.success) {
      throw new Error(result.error || "Failed to run geo-grid check");
    }

    revalidatePath(`/dashboard/locations/${config[0].locationId}/insights`);

    return result;
  },
);

/**
 * Get the latest geo-grid result for a keyword
 */
export const getGeoGridResultsAction = createSafeAction(
  getGeoGridResultsSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership and get config
    const keyword = await db
      .select({
        id: keywords.id,
        locationId: keywords.locationId,
      })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(keywords.id, input.keywordId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!keyword.length) {
      throw new Error("Keyword not found or access denied");
    }

    // Get config
    const config = await db.query.geoGridConfigs.findFirst({
      where: eq(geoGridConfigs.keywordId, input.keywordId),
    });

    if (!config) {
      return null; // No geo-grid configured yet
    }

    // Get latest result
    const result = await db.query.geoGridResults.findFirst({
      where: eq(geoGridResults.configId, config.id),
      orderBy: desc(geoGridResults.checkedAt),
    });

    if (!result) {
      return {
        config: {
          id: config.id,
          keywordId: config.keywordId,
          gridSize: config.gridSize,
          radiusKm: Number(config.radiusKm),
          centerLat: Number(config.centerLat),
          centerLng: Number(config.centerLng),
          checkFrequency: config.checkFrequency,
          isActive: config.isActive,
          nextCheckAt: config.nextCheckAt?.toISOString() || null,
          createdAt: config.createdAt.toISOString(),
          updatedAt: config.updatedAt.toISOString(),
        } as GeoGridConfig,
        result: null,
      };
    }

    // Get previous result for comparison
    const prevResult = result.prevResultId
      ? await db.query.geoGridResults.findFirst({
          where: eq(geoGridResults.id, result.prevResultId),
        })
      : null;

    const detailedResult: GeoGridDetailedResult = {
      id: result.id,
      configId: result.configId,
      gridSize: result.gridSize,
      totalPoints: result.totalPoints,
      points: result.points as GridPointResult[],
      stats: {
        avgRank: result.avgRank ? Number(result.avgRank) : null,
        medianRank: result.medianRank ? Number(result.medianRank) : null,
        bestRank: result.bestRank,
        worstRank: result.worstRank,
        top3Count: result.top3Count || 0,
        top3Percentage: result.top3Percentage
          ? Number(result.top3Percentage)
          : 0,
        top10Count: result.top10Count || 0,
        top10Percentage: result.top10Percentage
          ? Number(result.top10Percentage)
          : 0,
        notRankingCount: result.notRankingCount || 0,
        coverageScore: result.coverageScore || 0,
      },
      comparison: prevResult
        ? {
            prevCoverageScore: prevResult.coverageScore || 0,
            coverageChange: result.coverageChange
              ? Number(result.coverageChange)
              : 0,
            rankImprovedCount: result.rankImprovedCount || 0,
            rankDeclinedCount: result.rankDeclinedCount || 0,
          }
        : null,
      checkedAt: result.checkedAt?.toISOString() || new Date().toISOString(),
    };

    return {
      config: {
        id: config.id,
        keywordId: config.keywordId,
        gridSize: config.gridSize,
        radiusKm: Number(config.radiusKm),
        centerLat: Number(config.centerLat),
        centerLng: Number(config.centerLng),
        checkFrequency: config.checkFrequency,
        isActive: config.isActive,
        nextCheckAt: config.nextCheckAt?.toISOString() || null,
        createdAt: config.createdAt.toISOString(),
        updatedAt: config.updatedAt.toISOString(),
      } as GeoGridConfig,
      result: detailedResult,
    };
  },
);

/**
 * Get geo-grid check history for a keyword
 */
export const getGeoGridHistoryAction = createSafeAction(
  getGeoGridHistorySchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership
    const keyword = await db
      .select({
        id: keywords.id,
      })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(keywords.id, input.keywordId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!keyword.length) {
      throw new Error("Keyword not found or access denied");
    }

    // Get history
    const history = await getGeoGridHistory(input.keywordId, input.limit);

    return history.map((r) => ({
      id: r.id,
      configId: r.configId,
      gridSize: r.gridSize,
      totalPoints: r.totalPoints,
      coverageScore: r.coverageScore || 0,
      avgRank: r.avgRank ? Number(r.avgRank) : null,
      top3Percentage: r.top3Percentage ? Number(r.top3Percentage) : 0,
      top10Percentage: r.top10Percentage ? Number(r.top10Percentage) : 0,
      coverageChange: r.coverageChange ? Number(r.coverageChange) : null,
      checkedAt: r.checkedAt?.toISOString() || new Date().toISOString(),
    })) as GeoGridResultSummary[];
  },
);

/**
 * Preview grid points without saving
 * Used for the setup UI
 */
export const previewGridAction = createSafeAction(
  previewGridSchema,
  async (input) => {
    const points = generateGridPoints(
      input.centerLat,
      input.centerLng,
      input.gridSize,
      input.radiusKm,
    );

    return {
      gridSize: input.gridSize,
      radiusKm: input.radiusKm,
      totalPoints: points.length,
      points: points,
      bounds: {
        north: Math.max(...points.map((p) => p.lat)),
        south: Math.min(...points.map((p) => p.lat)),
        east: Math.max(...points.map((p) => p.lng)),
        west: Math.min(...points.map((p) => p.lng)),
      },
    };
  },
);

/**
 * Get geo-grid config for a keyword
 */
export const getGeoGridConfigAction = createSafeAction(
  getGeoGridConfigSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership
    const keyword = await db
      .select({
        id: keywords.id,
      })
      .from(keywords)
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(keywords.id, input.keywordId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!keyword.length) {
      throw new Error("Keyword not found or access denied");
    }

    const config = await db.query.geoGridConfigs.findFirst({
      where: eq(geoGridConfigs.keywordId, input.keywordId),
    });

    if (!config) {
      return null;
    }

    return {
      id: config.id,
      keywordId: config.keywordId,
      gridSize: config.gridSize,
      radiusKm: Number(config.radiusKm),
      centerLat: Number(config.centerLat),
      centerLng: Number(config.centerLng),
      checkFrequency: config.checkFrequency,
      isActive: config.isActive,
      nextCheckAt: config.nextCheckAt?.toISOString() || null,
      createdAt: config.createdAt.toISOString(),
      updatedAt: config.updatedAt.toISOString(),
    } as GeoGridConfig;
  },
);

/**
 * Delete geo-grid config and all results
 */
export const deleteGeoGridConfigAction = createSafeAction(
  deleteGeoGridConfigSchema,
  async (input, ctx) => {
    const { db, user } = ctx;

    // Verify ownership
    const config = await db
      .select({
        configId: geoGridConfigs.id,
        locationId: keywords.locationId,
      })
      .from(geoGridConfigs)
      .innerJoin(keywords, eq(geoGridConfigs.keywordId, keywords.id))
      .innerJoin(locations, eq(keywords.locationId, locations.id))
      .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
      .where(
        and(
          eq(geoGridConfigs.id, input.configId),
          eq(googleAccounts.profileId, user.id),
        ),
      )
      .limit(1);

    if (!config.length) {
      throw new Error("Config not found or access denied");
    }

    // Delete config (cascade will delete results)
    await db
      .delete(geoGridConfigs)
      .where(eq(geoGridConfigs.id, input.configId));

    revalidatePath(`/dashboard/locations/${config[0].locationId}/insights`);

    return { success: true };
  },
);
