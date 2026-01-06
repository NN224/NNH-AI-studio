/**
 * NNH AI Studio - Competitive Intelligence System
 *
 * Monitors and analyzes competitors:
 * - Track competitor ratings and reviews
 * - Detect changes and opportunities
 * - Generate strategic insights
 */

import { db } from "@/lib/db";
import {
  competitors,
  competitorChanges,
  competitorInsights,
  locations,
  type Competitor,
  type NewCompetitor,
  type CompetitorChange,
  type NewCompetitorChange,
  type CompetitorInsight,
  type NewCompetitorInsight,
} from "@/lib/db/schema";
import { eq, and, desc, sql, isNull } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";

// Types
export type CompetitorChangeType =
  | "rating_change"
  | "review_count_change"
  | "new_photos"
  | "hours_change"
  | "new_offer"
  | "price_change"
  | "new_service"
  | "closed_temporarily"
  | "closed_permanently";

export type InsightType =
  | "response_pattern"
  | "pricing_trend"
  | "service_gap"
  | "strength"
  | "weakness"
  | "opportunity"
  | "threat";

interface PlaceDetails {
  name: string;
  placeId: string;
  address: string;
  phone?: string;
  website?: string;
  rating: number;
  reviewCount: number;
  priceLevel?: number;
  businessStatus: string;
  photos?: number;
  hours?: Record<string, string>;
}

interface ChangeDetectionResult {
  changeType: CompetitorChangeType;
  previousValue: unknown;
  newValue: unknown;
  magnitude?: number;
  isOpportunity: boolean;
  isThreat: boolean;
  suggestedResponse?: string;
}

// ==========================================
// Competitor Management
// ==========================================

/**
 * Add a competitor to track
 */
export async function addCompetitor(
  locationId: string,
  competitorData: {
    name: string;
    googlePlaceId?: string;
    address?: string;
    phone?: string;
    website?: string;
  },
  addedBy?: string
): Promise<Competitor> {
  const [competitor] = await db
    .insert(competitors)
    .values({
      locationId,
      name: competitorData.name,
      googlePlaceId: competitorData.googlePlaceId,
      address: competitorData.address,
      phone: competitorData.phone,
      website: competitorData.website,
      addedBy,
    })
    .returning();

  return competitor;
}

/**
 * Get all competitors for a location
 */
export async function getCompetitors(
  locationId: string,
  activeOnly: boolean = true
): Promise<Competitor[]> {
  const conditions = [eq(competitors.locationId, locationId)];

  if (activeOnly) {
    conditions.push(eq(competitors.isActive, true));
  }

  return db
    .select()
    .from(competitors)
    .where(and(...conditions))
    .orderBy(desc(competitors.createdAt));
}

/**
 * Update competitor data from Google Places
 */
export async function updateCompetitorFromPlaces(
  competitorId: string,
  placeDetails: PlaceDetails
): Promise<{
  competitor: Competitor;
  changes: ChangeDetectionResult[];
}> {
  // Get current competitor data
  const [current] = await db
    .select()
    .from(competitors)
    .where(eq(competitors.id, competitorId));

  if (!current) {
    throw new Error("Competitor not found");
  }

  const changes: ChangeDetectionResult[] = [];

  // Detect rating change
  if (
    current.currentRating !== null &&
    Math.abs(placeDetails.rating - current.currentRating) >= 0.1
  ) {
    const ratingDiff = placeDetails.rating - current.currentRating;
    changes.push({
      changeType: "rating_change",
      previousValue: current.currentRating,
      newValue: placeDetails.rating,
      magnitude: ratingDiff,
      isOpportunity: ratingDiff < 0, // Competitor's rating dropped
      isThreat: ratingDiff > 0.3, // Significant rating increase
      suggestedResponse:
        ratingDiff < 0
          ? "Competitor rating dropped - opportunity to gain market share"
          : "Competitor rating improved - review your service quality",
    });
  }

  // Detect review count change
  if (current.currentReviewCount !== null) {
    const reviewDiff = placeDetails.reviewCount - current.currentReviewCount;
    if (reviewDiff > 10) {
      changes.push({
        changeType: "review_count_change",
        previousValue: current.currentReviewCount,
        newValue: placeDetails.reviewCount,
        magnitude: reviewDiff,
        isOpportunity: false,
        isThreat: reviewDiff > 50, // Large review surge
        suggestedResponse: `Competitor gained ${reviewDiff} reviews - consider increasing review collection efforts`,
      });
    }
  }

  // Detect business status change
  if (
    current.businessStatus &&
    current.businessStatus !== placeDetails.businessStatus
  ) {
    const isClosed =
      placeDetails.businessStatus === "CLOSED_TEMPORARILY" ||
      placeDetails.businessStatus === "CLOSED_PERMANENTLY";

    changes.push({
      changeType: isClosed ? "closed_temporarily" : "hours_change",
      previousValue: current.businessStatus,
      newValue: placeDetails.businessStatus,
      isOpportunity: isClosed,
      isThreat: false,
      suggestedResponse: isClosed
        ? "Competitor closed - opportunity to capture their customers"
        : undefined,
    });
  }

  // Update competitor record
  const [updated] = await db
    .update(competitors)
    .set({
      currentRating: placeDetails.rating,
      currentReviewCount: placeDetails.reviewCount,
      priceLevel: placeDetails.priceLevel,
      businessStatus: placeDetails.businessStatus,
      lastSnapshot: {
        rating: placeDetails.rating,
        reviewCount: placeDetails.reviewCount,
        photos: placeDetails.photos ?? 0,
        hours: placeDetails.hours ?? {},
        fetchedAt: new Date().toISOString(),
      },
      lastSyncAt: new Date(),
      syncError: null,
      updatedAt: new Date(),
    })
    .where(eq(competitors.id, competitorId))
    .returning();

  // Save detected changes
  for (const change of changes) {
    await db.insert(competitorChanges).values({
      competitorId,
      locationId: current.locationId,
      changeType: change.changeType,
      previousValue: change.previousValue,
      newValue: change.newValue,
      changeMagnitude: change.magnitude,
      isOpportunity: change.isOpportunity,
      isThreat: change.isThreat,
      suggestedResponse: change.suggestedResponse,
    });
  }

  return {
    competitor: updated,
    changes,
  };
}

/**
 * Record sync error for a competitor
 */
export async function recordCompetitorSyncError(
  competitorId: string,
  error: string
): Promise<void> {
  await db
    .update(competitors)
    .set({
      syncError: error,
      lastSyncAt: new Date(),
      updatedAt: new Date(),
    })
    .where(eq(competitors.id, competitorId));
}

/**
 * Remove a competitor
 */
export async function removeCompetitor(competitorId: string): Promise<boolean> {
  await db
    .update(competitors)
    .set({
      isActive: false,
      updatedAt: new Date(),
    })
    .where(eq(competitors.id, competitorId));

  return true;
}

// ==========================================
// Change Detection & Analysis
// ==========================================

/**
 * Get unreviewed changes for a location
 */
export async function getUnreviewedChanges(
  locationId: string
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isReviewed, false)
      )
    )
    .orderBy(desc(competitorChanges.detectedAt));
}

/**
 * Mark a change as reviewed
 */
export async function markChangeReviewed(
  changeId: string,
  userId: string
): Promise<void> {
  await db
    .update(competitorChanges)
    .set({
      isReviewed: true,
      reviewedAt: new Date(),
      reviewedBy: userId,
    })
    .where(eq(competitorChanges.id, changeId));
}

/**
 * Get opportunities (positive changes for your business)
 */
export async function getOpportunities(
  locationId: string
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isOpportunity, true),
        eq(competitorChanges.isReviewed, false)
      )
    )
    .orderBy(desc(competitorChanges.detectedAt));
}

/**
 * Get threats (negative changes for your business)
 */
export async function getThreats(
  locationId: string
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isThreat, true),
        eq(competitorChanges.isReviewed, false)
      )
    )
    .orderBy(desc(competitorChanges.detectedAt));
}

// ==========================================
// Insights Generation
// ==========================================

/**
 * Generate competitive insights using AI
 */
export async function generateCompetitiveInsights(
  locationId: string
): Promise<CompetitorInsight[]> {
  // Get location data
  const [location] = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId));

  if (!location) {
    throw new Error("Location not found");
  }

  // Get competitors
  const competitorList = await getCompetitors(locationId);

  if (competitorList.length === 0) {
    return [];
  }

  // Get recent changes
  const recentChanges = await db
    .select()
    .from(competitorChanges)
    .where(eq(competitorChanges.locationId, locationId))
    .orderBy(desc(competitorChanges.detectedAt))
    .limit(20);

  // Build analysis prompt
  const competitorSummary = competitorList
    .map(
      (c) =>
        `- ${c.name}: Rating ${c.currentRating ?? "N/A"}, ${c.currentReviewCount ?? 0} reviews`
    )
    .join("\n");

  const changesSummary = recentChanges
    .map(
      (c) =>
        `- ${c.changeType}: ${JSON.stringify(c.previousValue)} → ${JSON.stringify(c.newValue)}`
    )
    .join("\n");

  const prompt = `Analyze the competitive landscape for a business and provide strategic insights.

Business: ${location.locationName}
Category: ${location.primaryCategory || "General Business"}
Current Rating: ${location.averageRating ?? "N/A"}

Competitors:
${competitorSummary}

Recent Competitor Changes:
${changesSummary || "No recent changes"}

Provide 2-3 strategic insights in JSON format:
{
  "insights": [
    {
      "type": "opportunity|threat|strength|weakness|service_gap",
      "title": "Brief title",
      "description": "Detailed description",
      "suggestedActions": [
        {
          "action": "Specific action to take",
          "priority": "high|medium|low",
          "expectedImpact": "Expected outcome"
        }
      ],
      "confidence": 0.8
    }
  ]
}`;

  try {
    const { text } = await generateText({
      model: AI_CONFIG.chatModel,
      prompt,
      temperature: 0.3,
    });

    // Parse AI response
    const jsonMatch = text.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return [];
    }

    const parsed = JSON.parse(jsonMatch[0]);
    const insights: CompetitorInsight[] = [];

    for (const insight of parsed.insights || []) {
      const [saved] = await db
        .insert(competitorInsights)
        .values({
          locationId,
          insightType: insight.type as InsightType,
          title: insight.title,
          description: insight.description,
          suggestedActions: insight.suggestedActions,
          confidence: insight.confidence || 0.7,
          expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        })
        .returning();

      insights.push(saved);
    }

    return insights;
  } catch (error) {
    console.error("[Competitive] Error generating insights:", error);
    return [];
  }
}

/**
 * Get active insights for a location
 */
export async function getActiveInsights(
  locationId: string
): Promise<CompetitorInsight[]> {
  const now = new Date();

  return db
    .select()
    .from(competitorInsights)
    .where(
      and(
        eq(competitorInsights.locationId, locationId),
        eq(competitorInsights.isActive, true),
        sql`(${competitorInsights.expiresAt} IS NULL OR ${competitorInsights.expiresAt} > ${now})`
      )
    )
    .orderBy(desc(competitorInsights.generatedAt));
}

/**
 * Mark insight as acted upon
 */
export async function markInsightActedUpon(insightId: string): Promise<void> {
  await db
    .update(competitorInsights)
    .set({
      isActedUpon: true,
      actedUponAt: new Date(),
    })
    .where(eq(competitorInsights.id, insightId));
}

/**
 * Dismiss an insight
 */
export async function dismissInsight(insightId: string): Promise<void> {
  await db
    .update(competitorInsights)
    .set({
      isActive: false,
    })
    .where(eq(competitorInsights.id, insightId));
}

// ==========================================
// Competitive Analysis
// ==========================================

/**
 * Get competitive position analysis
 */
export async function getCompetitivePosition(locationId: string): Promise<{
  position: "leader" | "challenger" | "follower" | "nicher";
  yourRating: number | null;
  avgCompetitorRating: number;
  ratingAdvantage: number;
  reviewCountComparison: "more" | "similar" | "fewer";
  strengths: string[];
  weaknesses: string[];
}> {
  // Get location
  const [location] = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId));

  if (!location) {
    throw new Error("Location not found");
  }

  // Get competitors
  const competitorList = await getCompetitors(locationId);

  const competitorRatings = competitorList
    .filter((c) => c.currentRating !== null)
    .map((c) => c.currentRating!);

  const avgCompetitorRating =
    competitorRatings.length > 0
      ? competitorRatings.reduce((a, b) => a + b, 0) / competitorRatings.length
      : 0;

  const yourRating = location.averageRating ? Number(location.averageRating) : null;
  const ratingAdvantage = yourRating !== null ? yourRating - avgCompetitorRating : 0;

  // Determine position
  let position: "leader" | "challenger" | "follower" | "nicher" = "follower";

  if (ratingAdvantage > 0.3) {
    position = "leader";
  } else if (ratingAdvantage > 0) {
    position = "challenger";
  } else if (ratingAdvantage > -0.3) {
    position = "follower";
  } else {
    position = "nicher";
  }

  // Compare review counts
  const avgCompetitorReviews =
    competitorList.reduce((sum, c) => sum + (c.currentReviewCount ?? 0), 0) /
    (competitorList.length || 1);

  const yourReviews = location.totalReviewCount ?? 0;
  let reviewCountComparison: "more" | "similar" | "fewer" = "similar";

  if (yourReviews > avgCompetitorReviews * 1.2) {
    reviewCountComparison = "more";
  } else if (yourReviews < avgCompetitorReviews * 0.8) {
    reviewCountComparison = "fewer";
  }

  // Generate strengths and weaknesses
  const strengths: string[] = [];
  const weaknesses: string[] = [];

  if (ratingAdvantage > 0.2) {
    strengths.push("Higher customer satisfaction rating");
  }
  if (ratingAdvantage < -0.2) {
    weaknesses.push("Lower rating than competitors");
  }

  if (reviewCountComparison === "more") {
    strengths.push("More reviews than competitors");
  }
  if (reviewCountComparison === "fewer") {
    weaknesses.push("Fewer reviews than competitors");
  }

  return {
    position,
    yourRating,
    avgCompetitorRating,
    ratingAdvantage,
    reviewCountComparison,
    strengths,
    weaknesses,
  };
}

/**
 * Get competitors needing sync
 */
export async function getCompetitorsNeedingSync(): Promise<Competitor[]> {
  const sixHoursAgo = new Date(Date.now() - 6 * 60 * 60 * 1000);

  return db
    .select()
    .from(competitors)
    .where(
      and(
        eq(competitors.isActive, true),
        sql`(${competitors.lastSyncAt} IS NULL OR ${competitors.lastSyncAt} < ${sixHoursAgo})`
      )
    )
    .orderBy(competitors.lastSyncAt);
}
