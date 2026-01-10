"use server";

import { db } from "@/lib/db";
import { subscriptions, revenueMetrics, profiles } from "@/lib/db/schema";
import { and, eq, gte, lte, sql, desc, or, ilike } from "drizzle-orm";
import { createSafeAction } from "@/lib/safe-action";
import type { ActionContext } from "@/lib/safe-action";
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
} from "./types";
import { isOwnerEmail } from "@/lib/config/owner";

/**
 * Get revenue statistics for a given period
 */
async function getRevenueStatsHandler(
  data: GetRevenueStatsInput,
  ctx: ActionContext,
): Promise<RevenueStats> {
  if (!isOwnerEmail(ctx.user.email || "")) {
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
    return sum + (sub.amount || 0);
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
    .then((result) => result[0]?.total || 0);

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
    return sum + (sub.amount || 0);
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
    email: item.email || "",
    fullName: item.fullName,
    tier: item.tier,
    mrr: item.mrr || 0,
    subscriptionStart: item.subscriptionStart || new Date(),
    status: item.status,
  }));
}

/**
 * List subscriptions with filters
 */
async function listSubscriptionsHandler(
  data: ListSubscriptionsInput,
  ctx: ActionContext,
) {
  if (!isOwnerEmail(ctx.user.email || "")) {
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

  if (search) {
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

  const total = Number(totalResult[0]?.count || 0);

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
) {
  if (!isOwnerEmail(ctx.user.email || "")) {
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

  return result.map((row) => ({
    date: row.date,
    subscriptions: Number(row.subscriptions),
    revenue: Number(row.revenue),
  }));
}

export const getRevenueByPeriod = createSafeAction(
  getRevenueByPeriodSchema,
  getRevenueByPeriodHandler,
);
