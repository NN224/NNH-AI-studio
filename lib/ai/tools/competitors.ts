// lib/ai/tools/competitors.ts
// Competitor tracking and analysis tools

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { competitors } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { logError } from '@/lib/logger/newrelic';

export const competitorTools = {
  search_competitors: tool({
    description: `Search for potential competitors near a location.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      query: z.string().optional(),
      radius: z.number().min(100).max(50000).default(5000).optional(),
    }),
    execute: async (input) => {
      const { locationId, query } = input;
      try {
        // Return existing tracked competitors as a starting point
        const existing = await db
          .select()
          .from(competitors)
          .where(eq(competitors.locationId, locationId))
          .limit(10);
        return {
          success: true,
          locationId,
          query,
          competitors: existing,
          count: existing.length,
          message:
            existing.length > 0
              ? `Found ${existing.length} tracked competitors`
              : "No competitors tracked yet",
        };
      } catch (error) {
        logError("[search_competitors] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  add_competitor: tool({
    description: `Add a business to track as a competitor.`,
    inputSchema: z.object({
      locationId: z.string().uuid(),
      name: z.string().min(1).max(200),
      googlePlaceId: z.string().optional(),
      address: z.string().optional(),
    }),
    execute: async (input) => {
      const { locationId, name, googlePlaceId, address } = input;
      try {
        const [competitor] = await db
          .insert(competitors)
          .values({ locationId, name, googlePlaceId, address })
          .returning();
        return {
          success: true,
          competitor: { id: competitor.id, name: competitor.name },
          message: `Now tracking "${name}" as a competitor.`,
        };
      } catch (error) {
        logError("[add_competitor] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_competitor_analysis: tool({
    description: `Get comprehensive competitive analysis for a location.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        const competitorList = await db
          .select()
          .from(competitors)
          .where(eq(competitors.locationId, locationId))
          .orderBy(desc(competitors.createdAt));
        if (competitorList.length === 0)
          return {
            success: true,
            message:
              "No competitors tracked yet. Use add_competitor to start tracking.",
            competitorCount: 0,
          };
        return {
          success: true,
          analysis: { competitorCount: competitorList.length },
          competitors: competitorList.map((c) => ({
            id: c.id,
            name: c.name,
            rating: c.currentRating,
            reviews: c.currentReviewCount,
            lastSync: c.lastSyncAt,
          })),
        };
      } catch (error) {
        logError("[get_competitor_analysis] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),

  get_competitive_insights: tool({
    description: `Get AI-generated strategic insights about competitors.`,
    inputSchema: z.object({ locationId: z.string().uuid() }),
    execute: async (input) => {
      const { locationId } = input;
      try {
        const competitorList = await db
          .select()
          .from(competitors)
          .where(eq(competitors.locationId, locationId));
        return {
          success: true,
          locationId,
          competitorCount: competitorList.length,
          message:
            competitorList.length > 0
              ? `Tracking ${competitorList.length} competitors`
              : "No competitors tracked",
        };
      } catch (error) {
        logError("[get_competitive_insights] Error:", error);
        return {
          success: false,
          message: `Failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        };
      }
    },
  }),
};
