// lib/ai/tools/competitors.ts
// Competitor tracking and analysis tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import {
  competitorTracking,
  competitorSnapshots,
  competitorInsights,
} from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";

export const competitorTools = {
  /**
   * Tool 31: Search Competitors
   * Search for potential competitors near a location
   */
  search_competitors: tool({
    description: `Search for potential competitors near a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      query: z
        .string()
        .optional()
        .describe("Search query for competitor name/type"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const competitors = await db
          .select()
          .from(competitorTracking)
          .where(eq(competitorTracking.locationId, locationId))
          .limit(20);

        return {
          success: true,
          competitors,
          count: competitors.length,
          message:
            competitors.length > 0
              ? `Found ${competitors.length} tracked competitors`
              : "No competitors tracked yet",
        };
      } catch (error) {
        console.error("[search_competitors] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 32: Add Competitor
   * Add a business to track as a competitor
   */
  add_competitor: tool({
    description: `Add a business to track as a competitor.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("Your location ID"),
      competitorName: z.string().describe("Competitor business name"),
      competitorPlaceId: z.string().describe("Google Place ID"),
    }),
    execute: async (input) => {
      const { locationId, competitorName, competitorPlaceId } = input;

      try {
        const [newCompetitor] = await db
          .insert(competitorTracking)
          .values({
            locationId,
            competitorName,
            competitorPlaceId,
            isActive: true,
          })
          .returning();

        return {
          success: true,
          competitor: newCompetitor,
          message: `Now tracking ${competitorName} as a competitor`,
        };
      } catch (error) {
        console.error("[add_competitor] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 33: Get Competitor Analysis
   * Get comprehensive competitive analysis for a location
   */
  get_competitor_analysis: tool({
    description: `Get comprehensive competitive analysis for a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
    }),
    execute: async (input) => {
      const { locationId } = input;

      try {
        const competitors = await db
          .select()
          .from(competitorTracking)
          .where(
            and(
              eq(competitorTracking.locationId, locationId),
              eq(competitorTracking.isActive, true),
            ),
          );

        if (competitors.length === 0) {
          return {
            success: true,
            message:
              "No competitors tracked. Use add_competitor to start tracking.",
            competitors: [],
          };
        }

        const analysis = await Promise.all(
          competitors.map(async (comp) => {
            const [latestSnapshot] = await db
              .select()
              .from(competitorSnapshots)
              .where(eq(competitorSnapshots.trackingId, comp.id))
              .orderBy(desc(competitorSnapshots.capturedAt))
              .limit(1);

            return {
              name: comp.competitorName,
              rating: latestSnapshot?.rating || null,
              reviewCount: latestSnapshot?.reviewCount || null,
              lastUpdated: latestSnapshot?.capturedAt || null,
            };
          }),
        );

        return {
          success: true,
          competitors: analysis,
          count: analysis.length,
        };
      } catch (error) {
        console.error("[get_competitor_analysis] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  /**
   * Tool 34: Get Competitive Insights
   * Get AI-generated strategic insights about competitors
   */
  get_competitive_insights: tool({
    description: `Get AI-generated strategic insights about competitors.`,
    inputSchema: z.object({
      locationId: z.string().uuid().describe("The location ID"),
      limit: z.number().min(1).max(10).default(5).optional(),
    }),
    execute: async (input) => {
      const { locationId, limit = 5 } = input;

      try {
        const insights = await db
          .select()
          .from(competitorInsights)
          .where(eq(competitorInsights.locationId, locationId))
          .orderBy(desc(competitorInsights.createdAt))
          .limit(limit);

        return {
          success: true,
          insights,
          count: insights.length,
        };
      } catch (error) {
        console.error("[get_competitive_insights] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
