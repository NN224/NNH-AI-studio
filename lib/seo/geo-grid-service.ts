// lib/seo/geo-grid-service.ts
// Service for Geo-Grid Rank Tracking
// Uses DataForSEO Maps API to check rankings at multiple geographic points

import { db } from "@/lib/db";
import { logger } from "@/lib/logger";
import {
  geoGridConfigs,
  geoGridResults,
  keywords,
  locations,
} from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { logError, logWarn } from "@/lib/logger";

// ============================================================================
// CONSTANTS
// ============================================================================

const DATAFORSEO_LOGIN = process.env.DATAFORSEO_LOGIN;
const DATAFORSEO_PASSWORD = process.env.DATAFORSEO_PASSWORD;
const DATAFORSEO_MAPS_ENDPOINT =
  "https://api.dataforseo.com/v3/serp/google/maps/live/advanced";

// Grid size options
export const GRID_SIZES = {
  small: 3, // 3x3 = 9 points
  medium: 5, // 5x5 = 25 points
  large: 7, // 7x7 = 49 points
} as const;

export type GridSize = (typeof GRID_SIZES)[keyof typeof GRID_SIZES];

// ============================================================================
// TYPES
// ============================================================================

export interface GridPoint {
  lat: number;
  lng: number;
  row: number;
  col: number;
}

export interface GridPointResult extends GridPoint {
  rank: number | null; // null = not ranking
  competitors: Array<{
    name: string;
    rank: number;
    rating?: number;
    reviews?: number;
  }>;
  error?: string;
}

export interface GeoGridCheckResult {
  success: boolean;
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
  comparison?: {
    prevCoverageScore: number;
    coverageChange: number;
    rankImprovedCount: number;
    rankDeclinedCount: number;
  };
  creditsUsed: number;
  checkDurationMs: number;
  error?: string;
}

interface DataForSEOMapsResponse {
  version: string;
  status_code: number;
  status_message: string;
  time: string;
  cost: number;
  tasks_count: number;
  tasks_error: number;
  tasks: Array<{
    id: string;
    status_code: number;
    status_message: string;
    time: string;
    cost: number;
    result_count: number;
    path: string[];
    data: {
      api: string;
      function: string;
      keyword: string;
      location_coordinate: string;
    };
    result?: Array<{
      keyword: string;
      type: string;
      se_domain: string;
      location_code: number;
      language_code: string;
      check_url: string;
      datetime: string;
      items_count: number;
      items?: Array<{
        type: string;
        rank_group: number;
        rank_absolute: number;
        domain?: string;
        title: string;
        url?: string;
        contact_url?: string;
        rating?: {
          rating_type: string;
          value: number;
          votes_count: number;
        };
        snippet?: string;
        address?: string;
        phone?: string;
        work_hours?: {
          current_status: string;
        };
        is_claimed?: boolean;
        local_pack?: {
          title: string;
        };
      }>;
    }>;
  }>;
}

// ============================================================================
// GRID GENERATION
// ============================================================================

/**
 * Generate grid points around a center coordinate
 * Creates a NxN grid of evenly spaced points
 */
export function generateGridPoints(
  centerLat: number,
  centerLng: number,
  gridSize: number,
  radiusKm: number,
): GridPoint[] {
  const points: GridPoint[] = [];

  // Calculate the spacing between points
  // At the equator, 1 degree ≈ 111 km
  // For latitude, this is consistent
  // For longitude, it varies by latitude: 111 * cos(latitude)
  const latDegreesPerKm = 1 / 111;
  const lngDegreesPerKm = 1 / (111 * Math.cos((centerLat * Math.PI) / 180));

  // Calculate grid bounds - handle gridSize === 1 to avoid divide by zero
  const halfGrid = Math.floor(gridSize / 2);
  const stepKm = gridSize <= 1 ? 0 : (radiusKm * 2) / (gridSize - 1);

  for (let row = 0; row < gridSize; row++) {
    for (let col = 0; col < gridSize; col++) {
      // Calculate offset from center
      const rowOffset = (row - halfGrid) * stepKm;
      const colOffset = (col - halfGrid) * stepKm;

      // Convert to lat/lng
      const lat = centerLat + rowOffset * latDegreesPerKm;
      const lng = centerLng + colOffset * lngDegreesPerKm;

      points.push({
        lat: Math.round(lat * 10000000) / 10000000, // 7 decimal places
        lng: Math.round(lng * 10000000) / 10000000,
        row,
        col,
      });
    }
  }

  return points;
}

// ============================================================================
// DATAFORSEO API
// ============================================================================

/**
 * Check ranking at a single point using DataForSEO Maps API
 */
async function checkRankingAtPoint(
  keyword: string,
  point: GridPoint,
  targetBusinessName: string,
): Promise<GridPointResult> {
  if ((DATAFORSEO_LOGIN ?? "") === "" || (DATAFORSEO_PASSWORD ?? "") === "") {
    return {
      ...point,
      rank: null,
      competitors: [],
      error: "DataForSEO credentials not configured",
    };
  }

  try {
    const postData = [
      {
        keyword: keyword,
        location_coordinate: `${point.lat},${point.lng},15z`, // z = zoom level
        language_code: "en",
        device: "mobile", // Maps usually searched on mobile
        os: "android",
        depth: 20, // Get top 20 results
      },
    ];

    // Retry logic with increasing timeout
    const MAX_RETRIES = 2;
    let response: Response | undefined;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const controller = new AbortController();
      const timeout = 60000 + attempt * 15000; // 60s, 75s, 90s
      const timeoutId = setTimeout(() => controller.abort(), timeout);

      try {
        response = await fetch(DATAFORSEO_MAPS_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization:
              "Basic " +
              Buffer.from(
                `${DATAFORSEO_LOGIN}:${DATAFORSEO_PASSWORD}`,
              ).toString("base64"),
            "Content-Type": "application/json",
          },
          body: JSON.stringify(postData),
          signal: controller.signal,
        });
        clearTimeout(timeoutId);
        break; // Success, exit retry loop
      } catch (fetchError) {
        clearTimeout(timeoutId);
        if (
          fetchError instanceof Error &&
          fetchError.name === "AbortError" &&
          attempt < MAX_RETRIES
        ) {
          logWarn(
            `[Geo-Grid] Timeout at point (${point.lat}, ${point.lng}), retrying (${attempt + 1}/${MAX_RETRIES})`,
          );
          await new Promise((resolve) =>
            setTimeout(resolve, 1000 * (attempt + 1)),
          );
          continue;
        }
        throw fetchError;
      }
    }

    if (response === undefined) {
      return {
        ...point,
        rank: null,
        competitors: [],
        error: "Request failed after retries",
      };
    }

    if (!response.ok) {
      return {
        ...point,
        rank: null,
        competitors: [],
        error: `API Error: ${response.status}`,
      };
    }

    const data = (await response.json()) as DataForSEOMapsResponse;

    if (data.status_code !== 20000 || !data.tasks?.[0]?.result?.[0]?.items) {
      return {
        ...point,
        rank: null,
        competitors: [],
        error: data.status_message || "No results",
      };
    }

    const items = data.tasks[0].result[0].items;
    const competitors: GridPointResult["competitors"] = [];
    let ourRank: number | null = null;

    // Process results
    for (const item of items) {
      if (item.type === "maps_search") {
        const rank = item.rank_group;
        const name = item.title;

        // Check if this is our business (fuzzy match)
        if (isBusinessMatch(name, targetBusinessName)) {
          ourRank = rank;
        }

        // Add to competitors list (top 10)
        if (rank <= 10) {
          competitors.push({
            name,
            rank,
            rating: item.rating?.value,
            reviews: item.rating?.votes_count,
          });
        }
      }
    }

    return {
      ...point,
      rank: ourRank,
      competitors,
    };
  } catch (error) {
    const isTimeout = error instanceof Error && error.name === "AbortError";
    logError(
      `[Geo-Grid] ${isTimeout ? "Timeout" : "Error"} at point (${point.lat}, ${point.lng}):`,
      error,
    );
    return {
      ...point,
      rank: null,
      competitors: [],
      error: isTimeout
        ? "Request timed out after retries"
        : error instanceof Error
          ? error.message
          : "Unknown error",
    };
  }
}

/**
 * Check if a business name matches our target (fuzzy matching)
 */
function isBusinessMatch(name: string, target: string): boolean {
  const normalize = (s: string): string =>
    s
      .toLowerCase()
      .replace(/[^a-z0-9]/g, "")
      .trim();

  const normalizedName = normalize(name);
  const normalizedTarget = normalize(target);

  // Exact match
  if (normalizedName === normalizedTarget) return true;

  // Contains match (both ways)
  if (
    normalizedName.includes(normalizedTarget) ||
    normalizedTarget.includes(normalizedName)
  ) {
    return true;
  }

  // Levenshtein distance for typos (simple check)
  if (normalizedName.length > 5 && normalizedTarget.length > 5) {
    const distance = levenshteinDistance(normalizedName, normalizedTarget);
    const maxLen = Math.max(normalizedName.length, normalizedTarget.length);
    if (distance / maxLen < 0.3) return true; // Less than 30% different
  }

  return false;
}

/**
 * Simple Levenshtein distance calculation
 */
function levenshteinDistance(a: string, b: string): number {
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix: number[][] = [];

  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }

  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1,
          matrix[i][j - 1] + 1,
          matrix[i - 1][j] + 1,
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

// ============================================================================
// MAIN SERVICE FUNCTIONS
// ============================================================================

/**
 * Run a geo-grid check for a keyword
 * This is the main entry point
 */
export async function runGeoGridCheck(
  configId: string,
): Promise<GeoGridCheckResult> {
  const startTime = Date.now();
  let creditsUsed = 0;

  try {
    // 1. Get the config with keyword and location
    const config = await db.query.geoGridConfigs.findFirst({
      where: eq(geoGridConfigs.id, configId),
    });

    if (!config) {
      return {
        success: false,
        configId,
        gridSize: 0,
        totalPoints: 0,
        points: [],
        stats: createEmptyStats(),
        creditsUsed: 0,
        checkDurationMs: Date.now() - startTime,
        error: "Config not found",
      };
    }

    // 2. Get keyword details
    const keyword = await db.query.keywords.findFirst({
      where: eq(keywords.id, config.keywordId),
    });

    if (!keyword) {
      return {
        success: false,
        configId,
        gridSize: config.gridSize,
        totalPoints: 0,
        points: [],
        stats: createEmptyStats(),
        creditsUsed: 0,
        checkDurationMs: Date.now() - startTime,
        error: "Keyword not found",
      };
    }

    // 3. Get location for business name
    const location = await db.query.locations.findFirst({
      where: eq(locations.id, keyword.locationId),
    });

    if (!location) {
      return {
        success: false,
        configId,
        gridSize: config.gridSize,
        totalPoints: 0,
        points: [],
        stats: createEmptyStats(),
        creditsUsed: 0,
        checkDurationMs: Date.now() - startTime,
        error: "Location not found",
      };
    }

    // 4. Generate grid points
    const gridPoints = generateGridPoints(
      Number(config.centerLat),
      Number(config.centerLng),
      config.gridSize,
      Number(config.radiusKm),
    );

    logger.info({
      action: "geo-grid-check-start",
      keyword: keyword.term,
      points: gridPoints.length,
    });

    // 5. Check ranking at each point (with rate limiting)
    const results: GridPointResult[] = [];
    const batchSize = 5; // Process 5 points at a time to avoid overwhelming the API

    for (let i = 0; i < gridPoints.length; i += batchSize) {
      const batch = gridPoints.slice(i, i + batchSize);
      const batchResults = await Promise.all(
        batch.map((point) =>
          checkRankingAtPoint(keyword.term, point, location.locationName),
        ),
      );
      results.push(...batchResults);
      creditsUsed += batch.length * 0.1; // Use actual batch length, not constant batchSize

      // Small delay between batches
      if (i + batchSize < gridPoints.length) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }

    // 6. Calculate statistics
    const stats = calculateGridStats(results);

    // 7. Get previous result for comparison
    const prevResult = await db.query.geoGridResults.findFirst({
      where: eq(geoGridResults.configId, configId),
      orderBy: desc(geoGridResults.checkedAt),
    });

    let comparison: GeoGridCheckResult["comparison"];
    if (prevResult) {
      comparison = calculateComparison(
        results,
        prevResult.points as GridPointResult[],
        Number(prevResult.coverageScore),
      );
    }

    // 8. Save results to database
    const _savedResult = await db
      .insert(geoGridResults)
      .values({
        configId,
        gridSize: config.gridSize,
        totalPoints: gridPoints.length,
        points: results,
        avgRank: stats.avgRank?.toString(),
        medianRank: stats.medianRank?.toString(),
        bestRank: stats.bestRank,
        worstRank: stats.worstRank,
        top3Count: stats.top3Count,
        top3Percentage: stats.top3Percentage.toString(),
        top10Count: stats.top10Count,
        top10Percentage: stats.top10Percentage.toString(),
        notRankingCount: stats.notRankingCount,
        coverageScore: stats.coverageScore,
        prevResultId: prevResult?.id,
        rankImprovedCount:
          comparison?.rankImprovedCount !== null &&
          comparison?.rankImprovedCount !== undefined &&
          !Number.isNaN(comparison.rankImprovedCount)
            ? comparison.rankImprovedCount
            : 0,
        rankDeclinedCount:
          comparison?.rankDeclinedCount !== null &&
          comparison?.rankDeclinedCount !== undefined &&
          !Number.isNaN(comparison.rankDeclinedCount)
            ? comparison.rankDeclinedCount
            : 0,
        coverageChange: comparison?.coverageChange?.toString(),
        checkedAt: new Date(),
        checkDurationMs: Date.now() - startTime,
        creditsUsed: creditsUsed.toString(),
      })
      .returning();

    // 9. Update config with next check time
    const nextCheckAt = calculateNextCheckTime(config.checkFrequency);
    await db
      .update(geoGridConfigs)
      .set({
        nextCheckAt,
        updatedAt: new Date(),
      })
      .where(eq(geoGridConfigs.id, configId));

    logger.info({
      action: "geo-grid-check-complete",
      coverageScore: stats.coverageScore,
      durationMs: Date.now() - startTime,
    });

    return {
      success: true,
      configId,
      gridSize: config.gridSize,
      totalPoints: gridPoints.length,
      points: results,
      stats,
      comparison,
      creditsUsed,
      checkDurationMs: Date.now() - startTime,
    };
  } catch (error) {
    logError("[Geo-Grid] Error running check:", error);
    return {
      success: false,
      configId,
      gridSize: 0,
      totalPoints: 0,
      points: [],
      stats: createEmptyStats(),
      creditsUsed,
      checkDurationMs: Date.now() - startTime,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
}

// ============================================================================
// STATISTICS FUNCTIONS
// ============================================================================

/**
 * Calculate statistics from grid results
 */
function calculateGridStats(
  results: GridPointResult[],
): GeoGridCheckResult["stats"] {
  const rankedPoints = results.filter((r) => r.rank !== null);
  const ranks = rankedPoints.map((r) => r.rank!);

  if (ranks.length === 0) {
    return createEmptyStats();
  }

  // Sort for median calculation
  const sortedRanks = [...ranks].sort((a, b) => a - b);

  // Calculate median
  const midIndex = Math.floor(sortedRanks.length / 2);
  const medianRank =
    sortedRanks.length % 2 === 0
      ? (sortedRanks[midIndex - 1] + sortedRanks[midIndex]) / 2
      : sortedRanks[midIndex];

  // Count positions
  const top3Count = ranks.filter((r) => r <= 3).length;
  const top10Count = ranks.filter((r) => r <= 10).length;
  const notRankingCount = results.filter((r) => r.rank === null).length;

  // Calculate coverage score (weighted)
  // Top 3 = 100%, Top 10 = 50%, Not ranking = 0%
  const totalPoints = results.length;
  const coverageScore = Math.round(
    (top3Count * 100 + (top10Count - top3Count) * 50) / totalPoints,
  );

  return {
    avgRank:
      Math.round((ranks.reduce((a, b) => a + b, 0) / ranks.length) * 100) / 100,
    medianRank: Math.round(medianRank * 100) / 100,
    bestRank: Math.min(...ranks),
    worstRank: Math.max(...ranks),
    top3Count,
    top3Percentage: Math.round((top3Count / totalPoints) * 10000) / 100,
    top10Count,
    top10Percentage: Math.round((top10Count / totalPoints) * 10000) / 100,
    notRankingCount,
    coverageScore,
  };
}

/**
 * Create empty stats object
 */
function createEmptyStats(): GeoGridCheckResult["stats"] {
  return {
    avgRank: null,
    medianRank: null,
    bestRank: null,
    worstRank: null,
    top3Count: 0,
    top3Percentage: 0,
    top10Count: 0,
    top10Percentage: 0,
    notRankingCount: 0,
    coverageScore: 0,
  };
}

/**
 * Compare current results with previous results
 */
function calculateComparison(
  current: GridPointResult[],
  previous: GridPointResult[],
  prevCoverageScore: number,
): GeoGridCheckResult["comparison"] {
  let rankImprovedCount = 0;
  let rankDeclinedCount = 0;

  // Create a map of previous results by position
  const prevMap = new Map<string, number | null>();
  for (const p of previous) {
    prevMap.set(`${p.row}-${p.col}`, p.rank);
  }

  // Compare each point
  for (const curr of current) {
    const key = `${curr.row}-${curr.col}`;
    const prevRank = prevMap.get(key);

    if (prevRank !== undefined) {
      if (curr.rank !== null && prevRank !== null) {
        if (curr.rank < prevRank) rankImprovedCount++;
        if (curr.rank > prevRank) rankDeclinedCount++;
      } else if (curr.rank !== null && prevRank === null) {
        // Started ranking
        rankImprovedCount++;
      } else if (curr.rank === null && prevRank !== null) {
        // Stopped ranking
        rankDeclinedCount++;
      }
    }
  }

  const currentCoverage = calculateGridStats(current).coverageScore;

  return {
    prevCoverageScore,
    coverageChange: currentCoverage - prevCoverageScore,
    rankImprovedCount,
    rankDeclinedCount,
  };
}

/**
 * Calculate next check time based on frequency
 */
function calculateNextCheckTime(frequency: string | null): Date {
  const now = new Date();

  switch (frequency) {
    case "daily":
      return new Date(now.getTime() + 24 * 60 * 60 * 1000);
    case "twice_weekly":
      return new Date(now.getTime() + 3.5 * 24 * 60 * 60 * 1000);
    case "weekly":
    default:
      return new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Get latest geo-grid result for a keyword
 */
export async function getLatestGeoGridResult(
  keywordId: string,
): Promise<typeof geoGridResults.$inferSelect | null> {
  const config = await db.query.geoGridConfigs.findFirst({
    where: eq(geoGridConfigs.keywordId, keywordId),
  });

  if (config === null || config === undefined) return null;

  const result = await db.query.geoGridResults.findFirst({
    where: eq(geoGridResults.configId, config.id),
    orderBy: desc(geoGridResults.checkedAt),
  });

  return result ?? null;
}

/**
 * Get geo-grid history for a keyword
 */
export async function getGeoGridHistory(
  keywordId: string,
  limit: number = 10,
): Promise<Array<typeof geoGridResults.$inferSelect>> {
  const config = await db.query.geoGridConfigs.findFirst({
    where: eq(geoGridConfigs.keywordId, keywordId),
  });

  if (config === null || config === undefined) return [];

  const results = await db.query.geoGridResults.findMany({
    where: eq(geoGridResults.configId, config.id),
    orderBy: desc(geoGridResults.checkedAt),
    limit,
  });

  return results;
}

/**
 * Setup geo-grid for a keyword
 */
export async function setupGeoGrid(
  keywordId: string,
  options: {
    gridSize?: GridSize;
    radiusKm?: number;
    centerLat: number;
    centerLng: number;
    checkFrequency?: "daily" | "twice_weekly" | "weekly";
  },
): Promise<typeof geoGridConfigs.$inferSelect> {
  const {
    gridSize = 5,
    radiusKm = 5,
    centerLat,
    centerLng,
    checkFrequency = "weekly",
  } = options;

  // Check if config already exists
  const existing = await db.query.geoGridConfigs.findFirst({
    where: eq(geoGridConfigs.keywordId, keywordId),
  });

  if (existing) {
    // Update existing
    const [updated] = await db
      .update(geoGridConfigs)
      .set({
        gridSize,
        radiusKm: radiusKm.toString(),
        centerLat: centerLat.toString(),
        centerLng: centerLng.toString(),
        checkFrequency,
        updatedAt: new Date(),
      })
      .where(eq(geoGridConfigs.id, existing.id))
      .returning();

    return updated;
  }

  // Create new
  const [created] = await db
    .insert(geoGridConfigs)
    .values({
      keywordId,
      gridSize,
      radiusKm: radiusKm.toString(),
      centerLat: centerLat.toString(),
      centerLng: centerLng.toString(),
      checkFrequency,
      nextCheckAt: new Date(), // Ready for immediate check
    })
    .returning();

  return created;
}
