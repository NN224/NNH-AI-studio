import { getLocation } from "@/app/data/locations";
import { getEntitlements } from "@/app/data/subscription";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { getCachedAuth } from "@/lib/auth";
import { AssistantClient } from "./assistant-client";
import { sanitizePromptParam } from "../_components/chat/prompt-param";
import {
  getAssistantReport,
  getAssistantReports,
} from "@/app/data/assistant-reports";
import { db } from "@/lib/db";
import { reviews, posts, googleAccounts } from "@/lib/db/schema";
import { eq, and, sql, or, isNull } from "drizzle-orm";

interface PageProps {
  params: Promise<{ id: string }>;
  searchParams: Promise<{
    prompt?: string | string[];
    report?: string | string[];
  }>;
}

/**
 * Compute agent stats for the assistant page
 * Fetches real data for unreplied reviews and recent review counts
 */
async function computeAgentStats(locationId: string): Promise<{
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
}> {
  const now = new Date();
  const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const [unrepliedStats, weekStats, ratingTrend] = await Promise.all([
    // Get unreplied reviews by sentiment
    db
      .select({
        total: sql<number>`count(*)::int`,
        positive: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} >= 4)::int`,
        negative: sql<number>`count(*) FILTER (WHERE ${reviews.starRating} <= 3)::int`,
        neutral: sql<number>`0::int`,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          eq(reviews.isReplied, false),
          or(isNull(reviews.reply), eq(reviews.reply, "")),
        ),
      ),

    // Get reviews from this week
    db
      .select({
        count: sql<number>`count(*)::int`,
      })
      .from(reviews)
      .where(
        and(
          eq(reviews.locationId, locationId),
          sql`${reviews.reviewDate} >= ${weekAgo.toISOString()}`,
        ),
      ),

    // Get rating change (last 7 days vs previous 7 days)
    db
      .select({
        recentAvg: sql<number>`avg(${reviews.starRating}) FILTER (WHERE ${reviews.reviewDate} >= ${weekAgo.toISOString()})`,
        previousAvg: sql<number>`avg(${reviews.starRating}) FILTER (WHERE ${reviews.reviewDate} >= ${thirtyDaysAgo.toISOString()} AND ${reviews.reviewDate} < ${weekAgo.toISOString()})`,
      })
      .from(reviews)
      .where(eq(reviews.locationId, locationId)),
  ]);

  const unreplied =
    unrepliedStats[0] !== undefined && unrepliedStats[0] !== null
      ? unrepliedStats[0]
      : {
          total: 0,
          positive: 0,
          negative: 0,
          neutral: 0,
        };
  const weekCount = weekStats[0]?.count ?? 0;
  const trend =
    ratingTrend[0] !== undefined && ratingTrend[0] !== null
      ? ratingTrend[0]
      : { recentAvg: null, previousAvg: null };

  const ratingChange =
    trend.recentAvg !== undefined &&
    trend.recentAvg !== null &&
    trend.previousAvg !== undefined &&
    trend.previousAvg !== null
      ? Number(trend.recentAvg) - Number(trend.previousAvg)
      : 0;

  return {
    pendingReplies: unreplied.total,
    ratingChange: Math.round(ratingChange * 100) / 100,
    positiveUnreplied: unreplied.positive,
    negativeUnreplied: unreplied.negative,
    neutralUnreplied: unreplied.neutral,
    newReviewsThisWeek: weekCount,
  };
}

function limitedQuota(
  entitlements: Awaited<ReturnType<typeof getEntitlements>>,
  key: "aiRepliesPerMonth" | "postsPerMonth" | "aiReportsPerMonth",
): { remaining: number; limit: number } | null {
  const limit = entitlements.quotas[key];
  return Number.isFinite(limit)
    ? { remaining: entitlements.remaining[key], limit }
    : null;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { id } = await params;
  const { isAuthenticated } = await getCachedAuth();

  if (!isAuthenticated) {
    return { title: "AI Assistant | NNH AI Studio" };
  }

  const location = await getLocation(id);
  return {
    title: location
      ? `AI Assistant - ${location.locationName} | NNH AI Studio`
      : "AI Assistant | NNH AI Studio",
  };
}

export default async function AssistantPage({
  params,
  searchParams,
}: PageProps): Promise<React.JSX.Element> {
  const { id: locationId } = await params;
  const [location, { prompt, report }] = await Promise.all([
    getLocation(locationId),
    searchParams,
  ]);

  if (!location) {
    notFound();
  }

  const now = new Date();
  const openReportId = typeof report === "string" ? report : null;

  // Load computed stats, subscription entitlements, account connection status, and post dates concurrently
  const [
    computedStats,
    entitlements,
    accountRows,
    postRows,
    reports,
    openReport,
  ] = await Promise.all([
    computeAgentStats(locationId),
    getEntitlements(),
    db
      .select({ status: googleAccounts.status })
      .from(googleAccounts)
      .where(eq(googleAccounts.id, location.accountId))
      .limit(1),
    db
      .select({
        latestDate: sql<Date | null>`COALESCE(MAX(${posts.publishedAt}), MAX(${posts.createdAt}))`,
      })
      .from(posts)
      .where(eq(posts.locationId, locationId)),
    getAssistantReports(locationId),
    openReportId === null
      ? Promise.resolve(null)
      : getAssistantReport(locationId, openReportId),
  ]);

  const postDate = postRows[0]?.latestDate
    ? new Date(postRows[0].latestDate)
    : location.lastPostDate
      ? new Date(location.lastPostDate)
      : null;

  const daysSinceLastPost =
    postDate !== null && !isNaN(postDate.getTime())
      ? Math.max(
          0,
          Math.floor(
            (now.getTime() - postDate.getTime()) / (24 * 60 * 60 * 1000),
          ),
        )
      : null;

  const googleStatus = accountRows[0]?.status ?? "disconnected";
  const isGoogleConnected = googleStatus === "connected";

  return (
    <AssistantClient
      locationId={location.id}
      locationName={location.locationName ?? ""}
      averageRating={Number(location.averageRating ?? 0)}
      totalReviewCount={Number(location.totalReviewCount ?? 0)}
      pendingReplies={computedStats.pendingReplies}
      ratingChange={computedStats.ratingChange}
      positiveUnreplied={computedStats.positiveUnreplied}
      negativeUnreplied={computedStats.negativeUnreplied}
      neutralUnreplied={computedStats.neutralUnreplied}
      newReviewsThisWeek={computedStats.newReviewsThisWeek}
      daysSinceLastPost={daysSinceLastPost}
      isGoogleConnected={isGoogleConnected}
      googleStatus={googleStatus}
      chatLimit={entitlements.quotas.chatMessagesPerMonth}
      chatUsed={entitlements.usage.chatMessagesPerMonth}
      chatRemaining={entitlements.remaining.chatMessagesPerMonth}
      replyQuota={limitedQuota(entitlements, "aiRepliesPerMonth")}
      postQuota={limitedQuota(entitlements, "postsPerMonth")}
      reportQuota={limitedQuota(entitlements, "aiReportsPerMonth")}
      initialPrompt={sanitizePromptParam(prompt)}
      reports={reports}
      openReportId={openReportId}
      openReport={openReport}
    />
  );
}
