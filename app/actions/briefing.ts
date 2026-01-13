// app/actions/briefing.ts
// Server Actions for Daily Briefing Management
// Handles cooldown checking and history tracking

"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { briefingHistory, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc } from "drizzle-orm";
import { db } from "@/lib/db";

// ============================================================================
// Zod Schemas
// ============================================================================

const checkBriefingCooldownSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  cooldownHours: z.number().min(1).max(24).default(4),
});

const saveBriefingSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  briefingType: z
    .enum(["daily_overview", "tab_specific", "on_demand"])
    .default("daily_overview"),
  summary: z.record(z.string(), z.unknown()).optional(),
});

const getBriefingHistorySchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  limit: z.number().min(1).max(50).default(10),
});

const getLastBriefingContentSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  cooldownHours: z.number().min(1).max(24).default(4),
});

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Check if a briefing can be triggered (cooldown check)
 *
 * Flow:
 * 1. Verify location ownership
 * 2. Get the most recent briefing for this location/user
 * 3. Check if cooldown period has passed
 */
export const checkBriefingCooldown = createSafeAction(
  checkBriefingCooldownSchema,
  async (input, ctx) => {
    const { user, requestId } = ctx;

    console.log("\n🔍 [Check Briefing Cooldown] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
      cooldownHours: input.cooldownHours,
    });

    try {
      // Step 1: Verify location ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // Step 2: Get the most recent briefing for this location/user
      const [lastBriefing] = await db
        .select({
          id: briefingHistory.id,
          createdAt: briefingHistory.createdAt,
        })
        .from(briefingHistory)
        .where(
          and(
            eq(briefingHistory.locationId, input.locationId),
            eq(briefingHistory.userId, user.id),
          ),
        )
        .orderBy(desc(briefingHistory.createdAt))
        .limit(1);

      // Step 3: Check if cooldown period has passed
      if (!lastBriefing) {
        console.log("✅ [Check Briefing Cooldown] No previous briefing found", {
          requestId,
        });
        return {
          canTrigger: true,
          lastBriefingAt: null,
          nextAvailableAt: null,
        };
      }

      const now = new Date();
      const lastBriefingTime = new Date(lastBriefing.createdAt);
      const hoursSinceLastBriefing =
        (now.getTime() - lastBriefingTime.getTime()) / (1000 * 60 * 60);
      const canTrigger = hoursSinceLastBriefing >= input.cooldownHours;

      // Calculate next available time
      const nextAvailableAt = canTrigger
        ? null
        : new Date(
            lastBriefingTime.getTime() + input.cooldownHours * 60 * 60 * 1000,
          );

      console.log("✅ [Check Briefing Cooldown] Result", {
        requestId,
        canTrigger,
        hoursSinceLastBriefing: Math.round(hoursSinceLastBriefing * 10) / 10,
      });

      return {
        canTrigger,
        lastBriefingAt: lastBriefingTime.toISOString(),
        nextAvailableAt: nextAvailableAt?.toISOString() ?? null,
      };
    } catch (error) {
      console.error("❌ [Check Briefing Cooldown] Failed", {
        requestId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Save a new briefing record
 *
 * Flow:
 * 1. Verify location ownership
 * 2. Insert new briefing record
 */
export const saveBriefing = createSafeAction(
  saveBriefingSchema,
  async (input, ctx) => {
    const { user, requestId } = ctx;

    console.log("\n💾 [Save Briefing] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
      briefingType: input.briefingType,
    });

    try {
      // Step 1: Verify location ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // Step 2: Insert new briefing record
      const [newBriefing] = await db
        .insert(briefingHistory)
        .values({
          locationId: input.locationId,
          userId: user.id,
          briefingType: input.briefingType,
          summary: input.summary ?? null,
        })
        .returning({
          id: briefingHistory.id,
          createdAt: briefingHistory.createdAt,
        });

      console.log("✅ [Save Briefing] Success", {
        requestId,
        briefingId: newBriefing.id,
      });

      return {
        briefingId: newBriefing.id,
        createdAt: newBriefing.createdAt.toISOString(),
      };
    } catch (error) {
      console.error("❌ [Save Briefing] Failed", {
        requestId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Get briefing history for a location
 *
 * Flow:
 * 1. Verify location ownership
 * 2. Fetch briefing history ordered by date
 */
export const getBriefingHistory = createSafeAction(
  getBriefingHistorySchema,
  async (input, ctx) => {
    const { user, requestId } = ctx;

    console.log("\n📜 [Get Briefing History] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
      limit: input.limit,
    });

    try {
      // Step 1: Verify location ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // Step 2: Fetch briefing history
      const history = await db
        .select({
          id: briefingHistory.id,
          briefingType: briefingHistory.briefingType,
          summary: briefingHistory.summary,
          createdAt: briefingHistory.createdAt,
        })
        .from(briefingHistory)
        .where(
          and(
            eq(briefingHistory.locationId, input.locationId),
            eq(briefingHistory.userId, user.id),
          ),
        )
        .orderBy(desc(briefingHistory.createdAt))
        .limit(input.limit);

      console.log("✅ [Get Briefing History] Success", {
        requestId,
        count: history.length,
      });

      return {
        briefings: history.map((b) => ({
          id: b.id,
          briefingType: b.briefingType,
          summary: b.summary,
          createdAt: b.createdAt.toISOString(),
        })),
      };
    } catch (error) {
      console.error("❌ [Get Briefing History] Failed", {
        requestId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Get the last briefing content if within cooldown period
 * Used to restore briefing messages on page refresh
 *
 * Flow:
 * 1. Verify location ownership
 * 2. Get the most recent briefing
 * 3. Check if within cooldown window
 * 4. Return messages content if available
 */
export const getLastBriefingContent = createSafeAction(
  getLastBriefingContentSchema,
  async (input, ctx) => {
    const { user, requestId } = ctx;

    console.log("\n📋 [Get Last Briefing Content] Starting", {
      requestId,
      userId: user.id,
      locationId: input.locationId,
    });

    try {
      // Step 1: Verify location ownership
      const isOwner = await ctx.helpers.verifyLocationOwnership(
        input.locationId,
      );
      if (!isOwner) {
        throw new Error("Location not found or access denied");
      }

      // Step 2: Get the most recent briefing
      const [lastBriefing] = await db
        .select({
          id: briefingHistory.id,
          summary: briefingHistory.summary,
          createdAt: briefingHistory.createdAt,
        })
        .from(briefingHistory)
        .where(
          and(
            eq(briefingHistory.locationId, input.locationId),
            eq(briefingHistory.userId, user.id),
          ),
        )
        .orderBy(desc(briefingHistory.createdAt))
        .limit(1);

      if (!lastBriefing) {
        console.log("✅ [Get Last Briefing Content] No briefing found", {
          requestId,
        });
        return { messages: null, createdAt: null };
      }

      // Step 3: Check if within cooldown window
      const now = new Date();
      const lastBriefingTime = new Date(lastBriefing.createdAt);
      const hoursSinceLastBriefing =
        (now.getTime() - lastBriefingTime.getTime()) / (1000 * 60 * 60);

      if (hoursSinceLastBriefing >= input.cooldownHours) {
        console.log("✅ [Get Last Briefing Content] Briefing expired", {
          requestId,
          hoursSinceLastBriefing: Math.round(hoursSinceLastBriefing * 10) / 10,
        });
        return { messages: null, createdAt: null };
      }

      // Step 4: Return messages if available
      const summary = lastBriefing.summary as {
        messages?: Array<{
          id: string;
          role: "user" | "assistant";
          content: string;
          createdAt: string;
        }>;
      } | null;

      console.log("✅ [Get Last Briefing Content] Returning content", {
        requestId,
        hasMessages: !!summary?.messages,
        messageCount: summary?.messages?.length ?? 0,
      });

      return {
        messages: summary?.messages ?? null,
        createdAt: lastBriefing.createdAt.toISOString(),
      };
    } catch (error) {
      console.error("❌ [Get Last Briefing Content] Failed", {
        requestId,
        error,
      });
      throw error;
    }
  },
);
