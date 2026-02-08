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
  type CompetitorChange,
  type CompetitorInsight,
} from "@/lib/db/schema";
import { eq, and, desc, sql } from "drizzle-orm";
import { generateText } from "ai";
import { AI_CONFIG } from "@/lib/ai/config";
import { logError } from '@/lib/logger/newrelic';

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
  addedBy?: string,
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
  activeOnly: boolean = true,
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
  placeDetails: PlaceDetails,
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
  error: string,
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
  locationId: string,
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isReviewed, false),
      ),
    )
    .orderBy(desc(competitorChanges.detectedAt));
}

/**
 * Mark a change as reviewed
 */
export async function markChangeReviewed(
  changeId: string,
  userId: string,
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
  locationId: string,
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isOpportunity, true),
        eq(competitorChanges.isReviewed, false),
      ),
    )
    .orderBy(desc(competitorChanges.detectedAt));
}

/**
 * Get threats (negative changes for your business)
 */
export async function getThreats(
  locationId: string,
): Promise<CompetitorChange[]> {
  return db
    .select()
    .from(competitorChanges)
    .where(
      and(
        eq(competitorChanges.locationId, locationId),
        eq(competitorChanges.isThreat, true),
        eq(competitorChanges.isReviewed, false),
      ),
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
  locationId: string,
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
        `- ${c.name}: Rating ${c.currentRating ?? "N/A"}, ${c.currentReviewCount ?? 0} reviews`,
    )
    .join("\n");

  const changesSummary = recentChanges
    .map(
      (c) =>
        `- ${c.changeType}: ${JSON.stringify(c.previousValue)} → ${JSON.stringify(c.newValue)}`,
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
    logError("[Competitive] Error generating insights:", error);
    return [];
  }
}

/**
 * Get active insights for a location
 */
export async function getActiveInsights(
  locationId: string,
): Promise<CompetitorInsight[]> {
  const now = new Date();

  return db
    .select()
    .from(competitorInsights)
    .where(
      and(
        eq(competitorInsights.locationId, locationId),
        eq(competitorInsights.isActive, true),
        sql`(${competitorInsights.expiresAt} IS NULL OR ${competitorInsights.expiresAt} > ${now})`,
      ),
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

  const yourRating = location.averageRating
    ? Number(location.averageRating)
    : null;
  const ratingAdvantage =
    yourRating !== null ? yourRating - avgCompetitorRating : 0;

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
        sql`(${competitors.lastSyncAt} IS NULL OR ${competitors.lastSyncAt} < ${sixHoursAgo})`,
      ),
    )
    .orderBy(competitors.lastSyncAt);
}

// =============================================================================
// PHASE 6: Enhanced Competitor Analysis
// =============================================================================

/**
 * SWOT Analysis based on competitive position
 */
export interface SWOTAnalysis {
  strengths: Array<{
    item: string;
    evidence: string;
    impact: "high" | "medium" | "low";
  }>;
  weaknesses: Array<{
    item: string;
    evidence: string;
    impact: "high" | "medium" | "low";
  }>;
  opportunities: Array<{
    item: string;
    evidence: string;
    timeframe: "immediate" | "short_term" | "long_term";
  }>;
  threats: Array<{
    item: string;
    evidence: string;
    severity: "critical" | "moderate" | "low";
  }>;
  overallScore: number; // 0-100
  lastUpdated: Date;
}

/**
 * Generate comprehensive SWOT analysis
 */
export async function generateSWOTAnalysis(
  locationId: string,
): Promise<SWOTAnalysis> {
  const position = await getCompetitivePosition(locationId);
  const competitorList = await getCompetitors(locationId);
  const recentChanges = await db
    .select()
    .from(competitorChanges)
    .where(eq(competitorChanges.locationId, locationId))
    .orderBy(desc(competitorChanges.detectedAt))
    .limit(30);

  const [_location] = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId));

  const swot: SWOTAnalysis = {
    strengths: [],
    weaknesses: [],
    opportunities: [],
    threats: [],
    overallScore: 50,
    lastUpdated: new Date(),
  };

  // Analyze Strengths
  if (position.ratingAdvantage > 0.3) {
    swot.strengths.push({
      item: "Superior Customer Satisfaction",
      evidence: `Rating ${position.ratingAdvantage.toFixed(1)} points above competitor average`,
      impact: "high",
    });
  }

  if (position.reviewCountComparison === "more") {
    swot.strengths.push({
      item: "Strong Review Volume",
      evidence: "More reviews than competitors, indicating higher visibility",
      impact: "medium",
    });
  }

  // Analyze Weaknesses
  if (position.ratingAdvantage < -0.2) {
    swot.weaknesses.push({
      item: "Lower Rating",
      evidence: `Rating ${Math.abs(position.ratingAdvantage).toFixed(1)} points below competitors`,
      impact: "high",
    });
  }

  if (position.reviewCountComparison === "fewer") {
    swot.weaknesses.push({
      item: "Limited Social Proof",
      evidence: "Fewer reviews may reduce customer trust",
      impact: "medium",
    });
  }

  // Analyze Opportunities from changes
  const opportunityChanges = recentChanges.filter((c) => c.isOpportunity);
  for (const change of opportunityChanges.slice(0, 3)) {
    swot.opportunities.push({
      item: `Competitor ${change.changeType.replace(/_/g, " ")}`,
      evidence: change.suggestedResponse || "Market shift detected",
      timeframe: "immediate",
    });
  }

  // Add market gap opportunities
  const competitorRatings = competitorList
    .filter((c) => c.currentRating)
    .map((c) => c.currentRating!);
  const avgCompRating =
    competitorRatings.length > 0
      ? competitorRatings.reduce((a, b) => a + b, 0) / competitorRatings.length
      : 4.0;

  if (avgCompRating < 4.2) {
    swot.opportunities.push({
      item: "Market Quality Gap",
      evidence:
        "Average competitor rating is below 4.2 - opportunity to differentiate on quality",
      timeframe: "short_term",
    });
  }

  // Analyze Threats
  const threatChanges = recentChanges.filter((c) => c.isThreat);
  for (const change of threatChanges.slice(0, 3)) {
    swot.threats.push({
      item: `Competitor ${change.changeType.replace(/_/g, " ")}`,
      evidence: change.suggestedResponse || "Competitive pressure increasing",
      severity:
        change.changeMagnitude && change.changeMagnitude > 0.5
          ? "critical"
          : "moderate",
    });
  }

  // Calculate overall score
  const strengthScore = swot.strengths.length * 15;
  const weaknessScore = swot.weaknesses.length * -10;
  const opportunityScore = swot.opportunities.length * 10;
  const threatScore = swot.threats.length * -8;
  swot.overallScore = Math.min(
    100,
    Math.max(
      0,
      50 + strengthScore + weaknessScore + opportunityScore + threatScore,
    ),
  );

  return swot;
}

/**
 * Competitive Benchmark Scorecard
 */
export interface BenchmarkScorecard {
  yourBusiness: {
    name: string;
    rating: number;
    reviewCount: number;
    responseRate: number;
  };
  competitors: Array<{
    name: string;
    rating: number;
    reviewCount: number;
    trend: "up" | "down" | "stable";
  }>;
  benchmarks: {
    rating: { yours: number; avg: number; best: number; percentile: number };
    reviews: { yours: number; avg: number; best: number; percentile: number };
    momentum: { yours: string; avg: string; leader: string };
  };
  recommendations: Array<{
    priority: "high" | "medium" | "low";
    area: string;
    action: string;
    expectedImpact: string;
  }>;
}

/**
 * Generate competitive benchmark scorecard
 */
export async function generateBenchmarkScorecard(
  locationId: string,
): Promise<BenchmarkScorecard> {
  const [location] = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId));

  if (!location) {
    throw new Error("Location not found");
  }

  const competitorList = await getCompetitors(locationId);

  // Calculate competitor averages
  const competitorRatings = competitorList
    .filter((c) => c.currentRating !== null)
    .map((c) => c.currentRating!);
  const competitorReviews = competitorList
    .filter((c) => c.currentReviewCount !== null)
    .map((c) => c.currentReviewCount!);

  const avgRating =
    competitorRatings.length > 0
      ? competitorRatings.reduce((a, b) => a + b, 0) / competitorRatings.length
      : 0;
  const avgReviews =
    competitorReviews.length > 0
      ? competitorReviews.reduce((a, b) => a + b, 0) / competitorReviews.length
      : 0;

  const bestRating = Math.max(...competitorRatings, 0);
  const bestReviews = Math.max(...competitorReviews, 0);

  const yourRating = Number(location.averageRating) || 0;
  const yourReviews = location.totalReviewCount || 0;

  // Calculate percentiles
  const allRatings = [...competitorRatings, yourRating].sort((a, b) => a - b);
  const allReviews = [...competitorReviews, yourReviews].sort((a, b) => a - b);

  const ratingPercentile =
    (allRatings.indexOf(yourRating) / allRatings.length) * 100;
  const reviewPercentile =
    (allReviews.indexOf(yourReviews) / allReviews.length) * 100;

  // Generate recommendations
  const recommendations: BenchmarkScorecard["recommendations"] = [];

  if (yourRating < avgRating) {
    recommendations.push({
      priority: "high",
      area: "Rating",
      action:
        "Focus on improving customer experience and addressing negative feedback",
      expectedImpact: `Increasing rating to match average could improve visibility by 20%`,
    });
  }

  if (yourReviews < avgReviews * 0.8) {
    recommendations.push({
      priority: "medium",
      area: "Reviews",
      action: "Implement review request strategy for satisfied customers",
      expectedImpact: `Reaching average review count could increase trust signals`,
    });
  }

  if (yourRating >= bestRating) {
    recommendations.push({
      priority: "low",
      area: "Leadership",
      action: "Maintain quality while expanding review volume",
      expectedImpact: "Cement market leadership position",
    });
  }

  return {
    yourBusiness: {
      name: location.locationName || "Your Business",
      rating: yourRating,
      reviewCount: yourReviews,
      responseRate: 0, // Would need to calculate from reviews
    },
    competitors: competitorList.map((c) => ({
      name: c.name,
      rating: c.currentRating || 0,
      reviewCount: c.currentReviewCount || 0,
      trend: "stable" as const, // Would need historical data
    })),
    benchmarks: {
      rating: {
        yours: yourRating,
        avg: Math.round(avgRating * 10) / 10,
        best: bestRating,
        percentile: Math.round(ratingPercentile),
      },
      reviews: {
        yours: yourReviews,
        avg: Math.round(avgReviews),
        best: bestReviews,
        percentile: Math.round(reviewPercentile),
      },
      momentum: {
        yours: "stable",
        avg: "stable",
        leader: competitorList[0]?.name || "Unknown",
      },
    },
    recommendations,
  };
}

/**
 * Competitor Response Pattern Analysis
 */
export interface ResponsePatternAnalysis {
  avgResponseTime: string;
  responseRate: number;
  commonPhrases: string[];
  toneAnalysis: {
    professional: number;
    friendly: number;
    apologetic: number;
    promotional: number;
  };
  bestPractices: string[];
}

/**
 * Generate competitive intelligence report
 */
export async function generateCompetitiveReport(locationId: string): Promise<{
  summary: string;
  swot: SWOTAnalysis;
  scorecard: BenchmarkScorecard;
  insights: CompetitorInsight[];
  actionPlan: Array<{
    priority: number;
    action: string;
    rationale: string;
    expectedOutcome: string;
  }>;
}> {
  // Run all analyses in parallel
  const [swot, scorecard, insights] = await Promise.all([
    generateSWOTAnalysis(locationId),
    generateBenchmarkScorecard(locationId),
    getActiveInsights(locationId),
  ]);

  // Generate AI summary
  const summaryPrompt = `Based on competitive analysis:
- SWOT Score: ${swot.overallScore}/100
- Rating Percentile: ${scorecard.benchmarks.rating.percentile}%
- Key Strengths: ${swot.strengths.map((s) => s.item).join(", ")}
- Key Threats: ${swot.threats.map((t) => t.item).join(", ")}

Write a 2-3 sentence executive summary of competitive position.`;

  let summary =
    "Competitive analysis complete. Review the detailed insights below.";
  try {
    const { text } = await generateText({
      model: AI_CONFIG.chatModel,
      prompt: summaryPrompt,
      temperature: 0.3,
    });
    summary = text;
  } catch (error) {
    logError("[Competitive] Error generating summary:", error);
  }

  // Generate action plan
  const actionPlan = [
    ...scorecard.recommendations.map((r) => ({
      priority: r.priority === "high" ? 1 : r.priority === "medium" ? 2 : 3,
      action: r.action,
      rationale: `${r.area}: ${r.expectedImpact}`,
      expectedOutcome: r.expectedImpact,
    })),
  ].sort((a, b) => a.priority - b.priority);

  return {
    summary,
    swot,
    scorecard,
    insights,
    actionPlan,
  };
}

/**
 * Track competitor review sentiment over time
 */
export interface CompetitorSentimentTrend {
  competitorId: string;
  competitorName: string;
  periods: Array<{
    period: string;
    rating: number;
    reviewCount: number;
    sentiment: "positive" | "neutral" | "negative";
  }>;
  trend: "improving" | "declining" | "stable";
}

/**
 * Get market share estimation based on review volume
 */
export async function estimateMarketShare(locationId: string): Promise<{
  yourShare: number;
  competitors: Array<{ name: string; share: number }>;
  totalMarketReviews: number;
}> {
  const [location] = await db
    .select()
    .from(locations)
    .where(eq(locations.id, locationId));

  const competitorList = await getCompetitors(locationId);

  const yourReviews = location?.totalReviewCount || 0;
  const competitorReviews = competitorList.map((c) => ({
    name: c.name,
    reviews: c.currentReviewCount || 0,
  }));

  const totalReviews =
    yourReviews + competitorReviews.reduce((sum, c) => sum + c.reviews, 0);

  return {
    yourShare: totalReviews > 0 ? (yourReviews / totalReviews) * 100 : 0,
    competitors: competitorReviews.map((c) => ({
      name: c.name,
      share: totalReviews > 0 ? (c.reviews / totalReviews) * 100 : 0,
    })),
    totalMarketReviews: totalReviews,
  };
}
