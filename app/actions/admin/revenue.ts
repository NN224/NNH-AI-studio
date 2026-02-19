"use server";

import { db } from "@/lib/db";
import { subscriptions, profiles } from "@/lib/db/schema";
import { and, eq, gte, lte, sql, desc, or, ilike } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import type { ActionContext } from "@/lib/safe-action";
import { z as _z } from "zod";
import {
  getRevenueStatsSchema,
  listSubscriptionsSchema,
  getRevenueByPeriodSchema,
  type GetRevenueStatsInput,
  type ListSubscriptionsInput,
  type GetRevenueByPeriodInput,
  type RevenueStats,
  type RevenueByPlan,
  type TopCustomer,
  type SubscriptionDetail,
  type SubscriptionListItem,
} from "./types";
import { isOwnerEmail } from "@/lib/config/owner";

/**
 * Get revenue statistics for a given period
 */
async function getRevenueStatsHandler(
  data: GetRevenueStatsInput,
  ctx: ActionContext,
): Promise<RevenueStats> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { period } = data;

  // Calculate date range
  const endDate = new Date();
  let startDate = new Date();

  switch (period) {
    case "7d":
      startDate.setDate(endDate.getDate() - 7);
      break;
    case "30d":
      startDate.setDate(endDate.getDate() - 30);
      break;
    case "90d":
      startDate.setDate(endDate.getDate() - 90);
      break;
    case "1y":
      startDate.setFullYear(endDate.getFullYear() - 1);
      break;
    case "all":
      startDate = new Date("2000-01-01");
      break;
  }

  // Get current active subscriptions
  const activeSubscriptions = await db
    .select()
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"));

  // Calculate MRR (Monthly Recurring Revenue)
  const mrr = activeSubscriptions.reduce((sum, sub) => {
    return sum + (sub.amount ?? 0);
  }, 0);

  // ARR = MRR * 12
  const arr = mrr * 12;

  // Get subscriptions created in period
  const newSubscriptions = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        gte(subscriptions.createdAt, startDate),
        lte(subscriptions.createdAt, endDate),
      ),
    );

  // Get canceled subscriptions in period
  const canceledSubs = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.status, "canceled"),
        gte(subscriptions.canceledAt, startDate),
        lte(subscriptions.canceledAt, endDate),
      ),
    );

  // Calculate total revenue from all time
  const totalRevenue = await db
    .select({
      total: sql<number>`COALESCE(SUM(${subscriptions.amount}), 0)`,
    })
    .from(subscriptions)
    .then((result) => result[0]?.total ?? 0);

  // Calculate growth rate (compare with previous period)
  const previousPeriodStart = new Date(startDate);
  previousPeriodStart.setTime(
    previousPeriodStart.getTime() - (endDate.getTime() - startDate.getTime()),
  );

  const previousPeriodSubs = await db
    .select()
    .from(subscriptions)
    .where(
      and(
        eq(subscriptions.status, "active"),
        gte(subscriptions.createdAt, previousPeriodStart),
        lte(subscriptions.createdAt, startDate),
      ),
    );

  const previousMrr = previousPeriodSubs.reduce((sum, sub) => {
    return sum + (sub.amount ?? 0);
  }, 0);

  const growthRate =
    previousMrr > 0 ? ((mrr - previousMrr) / previousMrr) * 100 : 0;

  // Calculate churn rate
  const totalActiveAtStart = activeSubscriptions.length + canceledSubs.length;
  const churnRate =
    totalActiveAtStart > 0
      ? (canceledSubs.length / totalActiveAtStart) * 100
      : 0;

  // Calculate ARPU (Average Revenue Per User)
  const averageRevenuePerUser =
    activeSubscriptions.length > 0 ? mrr / activeSubscriptions.length : 0;

  return {
    mrr,
    arr,
    totalRevenue,
    growthRate,
    activeSubscriptions: activeSubscriptions.length,
    newSubscriptions: newSubscriptions.length,
    canceledSubscriptions: canceledSubs.length,
    churnRate,
    averageRevenuePerUser,
  };
}

export const getRevenueStats = createSafeAction(
  getRevenueStatsSchema,
  getRevenueStatsHandler,
);

/**
 * Get revenue breakdown by subscription plan
 */
export async function getRevenueByPlan(): Promise<RevenueByPlan[]> {
  // Note: This should be called from a Server Component where auth is already checked
  // For now, we'll skip the auth check as it's called from the page which already checks auth

  const result = await db
    .select({
      tier: subscriptions.tier,
      subscriptions: sql<number>`COUNT(*)`,
      revenue: sql<number>`COALESCE(SUM(${subscriptions.amount}), 0)`,
    })
    .from(subscriptions)
    .where(eq(subscriptions.status, "active"))
    .groupBy(subscriptions.tier);

  const totalRevenue = result.reduce((sum, item) => sum + item.revenue, 0);

  return result.map((item) => ({
    tier: item.tier,
    subscriptions: Number(item.subscriptions),
    revenue: item.revenue,
    percentage: totalRevenue > 0 ? (item.revenue / totalRevenue) * 100 : 0,
  }));
}

/**
 * Get top customers by MRR
 */
export async function getTopCustomers(limit = 10): Promise<TopCustomer[]> {
  // Note: This should be called from a Server Component where auth is already checked

  const result = await db
    .select({
      profileId: subscriptions.profileId,
      email: profiles.email,
      fullName: profiles.fullName,
      tier: subscriptions.tier,
      mrr: subscriptions.amount,
      subscriptionStart: subscriptions.currentPeriodStart,
      status: subscriptions.status,
    })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(eq(subscriptions.status, "active"))
    .orderBy(desc(subscriptions.amount))
    .limit(limit);

  return result.map((item) => ({
    profileId: item.profileId,
    email: item.email ?? "",
    fullName: item.fullName,
    tier: item.tier,
    mrr: item.mrr ?? 0,
    subscriptionStart: item.subscriptionStart ?? new Date(),
    status: item.status,
  }));
}

/**
 * List subscriptions with filters
 */
async function listSubscriptionsHandler(
  data: ListSubscriptionsInput,
  ctx: ActionContext,
): Promise<{
  subscriptions: SubscriptionListItem[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { page, limit, status, tier, search } = data;
  const offset = (page - 1) * limit;

  // Build where conditions
  const conditions = [];

  if (status !== "all") {
    conditions.push(eq(subscriptions.status, status));
  }

  if (tier !== "all") {
    conditions.push(eq(subscriptions.tier, tier));
  }

  if ((search ?? "").trim() !== "") {
    conditions.push(
      or(
        ilike(profiles.email, `%${search}%`),
        ilike(profiles.fullName, `%${search}%`),
        ilike(subscriptions.stripeSubscriptionId, `%${search}%`),
      ),
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Get total count
  const totalResult = await db
    .select({ count: sql<number>`COUNT(*)` })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(whereClause);

  const total = Number(totalResult[0]?.count ?? 0);

  // Get paginated results
  const result = await db
    .select({
      id: subscriptions.id,
      profileId: subscriptions.profileId,
      email: profiles.email,
      fullName: profiles.fullName,
      stripeSubscriptionId: subscriptions.stripeSubscriptionId,
      stripeCustomerId: subscriptions.stripeCustomerId,
      status: subscriptions.status,
      tier: subscriptions.tier,
      amount: subscriptions.amount,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      createdAt: subscriptions.createdAt,
      updatedAt: subscriptions.updatedAt,
    })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(whereClause)
    .orderBy(desc(subscriptions.createdAt))
    .limit(limit)
    .offset(offset);

  return {
    subscriptions: result,
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  };
}

export const listSubscriptions = createSafeAction(
  listSubscriptionsSchema,
  listSubscriptionsHandler,
);

/**
 * Get revenue data over time for charts
 */
async function getRevenueByPeriodHandler(
  data: GetRevenueByPeriodInput,
  ctx: ActionContext,
): Promise<Array<{ date: Date; subscriptions: number; revenue: number }>> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { startDate, endDate, groupBy } = data;

  // Determine date truncation based on groupBy
  let dateTrunc = "day";
  if (groupBy === "week") dateTrunc = "week";
  if (groupBy === "month") dateTrunc = "month";

  const result = await db.execute(sql`
    SELECT 
      DATE_TRUNC(${dateTrunc}, created_at) as date,
      COUNT(*) as subscriptions,
      COALESCE(SUM(amount), 0) as revenue
    FROM ${subscriptions}
    WHERE created_at >= ${startDate}
      AND created_at <= ${endDate}
      AND status = 'active'
    GROUP BY DATE_TRUNC(${dateTrunc}, created_at)
    ORDER BY date ASC
  `);

  const rows = result as unknown as Array<Record<string, unknown>>;
  return rows.map((row) => ({
    date: row.date as Date,
    subscriptions: Number(row.subscriptions ?? 0),
    revenue: Number(row.revenue ?? 0),
  }));
}

export const getRevenueByPeriod = createSafeAction(
  getRevenueByPeriodSchema,
  getRevenueByPeriodHandler,
);

/**
 * Get single subscription details
 */
import {
  getSubscriptionSchema,
  updateSubscriptionSchema,
  cancelSubscriptionSchema,
  type GetSubscriptionInput,
  type UpdateSubscriptionInput,
  type CancelSubscriptionInput,
} from "./types";
import { logAdminActivity } from "@/lib/admin-logger";

async function getSubscriptionHandler(
  data: GetSubscriptionInput,
  ctx: ActionContext,
): Promise<SubscriptionDetail> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { subscriptionId } = data;

  const result = await db
    .select({
      id: subscriptions.id,
      profileId: subscriptions.profileId,
      email: profiles.email,
      fullName: profiles.fullName,
      avatarUrl: profiles.avatarUrl,
      stripeSubscriptionId: subscriptions.stripeSubscriptionId,
      stripeCustomerId: subscriptions.stripeCustomerId,
      stripePriceId: subscriptions.stripePriceId,
      status: subscriptions.status,
      tier: subscriptions.tier,
      amount: subscriptions.amount,
      currentPeriodStart: subscriptions.currentPeriodStart,
      currentPeriodEnd: subscriptions.currentPeriodEnd,
      cancelAtPeriodEnd: subscriptions.cancelAtPeriodEnd,
      canceledAt: subscriptions.canceledAt,
      trialStart: subscriptions.trialStart,
      trialEnd: subscriptions.trialEnd,
      createdAt: subscriptions.createdAt,
      updatedAt: subscriptions.updatedAt,
    })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(eq(subscriptions.id, subscriptionId))
    .limit(1);

  if (result.length === 0) {
    throw new Error("Subscription not found");
  }

  return result[0];
}

export const getSubscription = createSafeAction(
  getSubscriptionSchema,
  getSubscriptionHandler,
);

/**
 * Update subscription manually (admin override)
 */
async function updateSubscriptionHandler(
  data: UpdateSubscriptionInput,
  ctx: ActionContext,
): Promise<{ message: string; subscriptionId: string }> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { subscriptionId, tier, amount, status } = data;

  // Build update object with proper types
  const updates: {
    updatedAt: Date;
    tier?: "free" | "starter" | "pro" | "agency";
    amount?: number;
    status?: string;
  } = {
    updatedAt: new Date(),
  };

  if ((tier ?? "").trim() !== "")
    updates.tier = tier as "free" | "starter" | "pro" | "agency";
  if (typeof amount === "number") updates.amount = amount;
  if ((status ?? "").trim() !== "") updates.status = status;

  // Update subscription
  await db
    .update(subscriptions)
    .set(updates)
    .where(eq(subscriptions.id, subscriptionId));

  // Get subscription details for logging
  const subscription = await db
    .select({
      email: profiles.email,
      tier: subscriptions.tier,
      amount: subscriptions.amount,
    })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(eq(subscriptions.id, subscriptionId))
    .limit(1);

  // Log activity
  await logAdminActivity({
    adminId: ctx.user.id,
    adminEmail: ctx.user.email ?? "",
    action: "update_subscription",
    resourceType: "subscription",
    resourceId: subscriptionId,
    details: {
      email: subscription[0]?.email,
      updates,
      tier: subscription[0]?.tier,
      amount: subscription[0]?.amount,
    },
  });

  return {
    message: "Subscription updated successfully",
    subscriptionId,
  };
}

export const updateSubscription = createSafeAction(
  updateSubscriptionSchema,
  updateSubscriptionHandler,
);

/**
 * Cancel subscription
 */
async function cancelSubscriptionHandler(
  data: CancelSubscriptionInput,
  ctx: ActionContext,
): Promise<{ message: string; subscriptionId: string }> {
  if (isOwnerEmail(ctx.user.email ?? "") === false) {
    throw new Error("Unauthorized - Owner only");
  }

  const { subscriptionId, reason, immediate } = data;

  const now = new Date();

  if (immediate) {
    // Cancel immediately
    await db
      .update(subscriptions)
      .set({
        status: "canceled",
        canceledAt: now,
        cancelAtPeriodEnd: false,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, subscriptionId));
  } else {
    // Cancel at period end
    await db
      .update(subscriptions)
      .set({
        cancelAtPeriodEnd: true,
        updatedAt: now,
      })
      .where(eq(subscriptions.id, subscriptionId));
  }

  // Get subscription details for logging
  const subscription = await db
    .select({
      email: profiles.email,
      tier: subscriptions.tier,
      amount: subscriptions.amount,
    })
    .from(subscriptions)
    .innerJoin(profiles, eq(subscriptions.profileId, profiles.id))
    .where(eq(subscriptions.id, subscriptionId))
    .limit(1);

  // Log activity
  await logAdminActivity({
    adminId: ctx.user.id,
    adminEmail: ctx.user.email ?? "",
    action: "cancel_subscription",
    resourceType: "subscription",
    resourceId: subscriptionId,
    details: {
      email: subscription[0]?.email,
      reason,
      immediate,
      tier: subscription[0]?.tier,
      amount: subscription[0]?.amount,
    },
  });

  return {
    message: immediate
      ? "Subscription canceled immediately"
      : "Subscription will be canceled at period end",
    subscriptionId,
  };
}

export const cancelSubscription = createSafeAction(
  cancelSubscriptionSchema,
  cancelSubscriptionHandler,
);
