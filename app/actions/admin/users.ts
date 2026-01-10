"use server";

import { createSafeAction } from "@/lib/safe-action";
import { db } from "@/lib/db";
import { profiles, googleAccounts, locations } from "@/lib/db/schema";
import { isOwnerEmail } from "@/lib/config/owner";
import { desc, like, or, eq, count } from "drizzle-orm";
import { listUsersSchema } from "./types";
import { z } from "zod";

/**
 * List all users with pagination and search
 */
export const listUsers = createSafeAction(
  listUsersSchema,
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { page, limit, search } = input;
    const offset = (page - 1) * limit;

    // Build query
    let query = db.select().from(profiles);

    if (search) {
      query = query.where(
        or(
          like(profiles.email, `%${search}%`),
          like(profiles.fullName, `%${search}%`),
        ),
      ) as typeof query;
    }

    // Get users with pagination
    const users = await query
      .orderBy(desc(profiles.createdAt))
      .limit(limit)
      .offset(offset);

    // Get total count
    const totalResult = await db.select({ count: count() }).from(profiles);
    const total = totalResult[0]?.count || 0;

    // Add empty counts (to be populated on detail page for performance)
    const usersWithCounts = users.map((user) => ({
      ...user,
      accountsCount: 0,
      locationsCount: 0,
    }));

    return {
      users: usersWithCounts,
      total,
      page,
      limit,
    };
  },
);

/**
 * Get user details by ID with stats
 */
export const getUserDetails = createSafeAction(
  z.object({ userId: z.string().uuid() }),
  async (input, ctx) => {
    const { user } = ctx;

    // Verify owner
    if (!isOwnerEmail(user.email)) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { userId } = input;

    // Get user
    const targetUser = await db.query.profiles.findFirst({
      where: eq(profiles.id, userId),
    });

    if (!targetUser) {
      throw new Error("User not found");
    }

    // Get user's accounts
    const accounts = await db.query.googleAccounts.findMany({
      where: eq(googleAccounts.profileId, userId),
    });

    // Get user's locations
    const accountIds = accounts.map((a) => a.id);
    const userLocations =
      accountIds.length > 0
        ? await db.query.locations.findMany({
            where: (locations, { inArray }) =>
              inArray(locations.accountId, accountIds),
          })
        : [];

    // Calculate stats
    const { reviews } = await import("@/lib/db/schema");
    const locationIds = userLocations.map((l) => l.id);

    // Get reviews count
    const reviewsCount =
      locationIds.length > 0
        ? await db
            .select({ count: count() })
            .from(reviews)
            .where(
              (reviews as any).locationId
                ? eq((reviews as any).locationId, locationIds[0])
                : undefined,
            )
        : [{ count: 0 }];

    // Get AI responses count (reviews with aiResponse)
    const aiResponsesCount =
      locationIds.length > 0
        ? await db
            .select({ count: count() })
            .from(reviews)
            .where(
              (reviews as any).aiResponse
                ? eq((reviews as any).hasAiResponse, true)
                : undefined,
            )
        : [{ count: 0 }];

    const stats = {
      totalAccounts: accounts.length,
      totalLocations: userLocations.length,
      totalReviews: reviewsCount[0]?.count || 0,
      totalAiResponses: aiResponsesCount[0]?.count || 0,
    };

    return {
      user: targetUser,
      accounts,
      locations: userLocations,
      stats,
    };
  },
);
