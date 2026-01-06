/**
 * NNH AI Studio - Overview Agent Implementation Example
 *
 * ⚠️ THIS IS AN EXAMPLE/TEMPLATE FILE
 * It demonstrates the architecture pattern but is not meant to be
 * imported directly. Copy the patterns to your actual implementation.
 *
 * This file shows a complete implementation of the Overview Agent
 * using the patterns we've established.
 *
 * Key Features:
 * - 5 specialized tools (not 13!)
 * - Focused system prompt (~800 tokens)
 * - Navigation to specialized agents
 * - Time-aware greetings
 * - Hybrid language support (English default, Arabic optional)
 */

/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @typescript-eslint/no-unused-vars */

import { z } from "zod";
import { tool } from "ai";
import { db } from "@/lib/db";
import { reviews, locations } from "@/lib/db/schema";
import { eq, sql, and, desc, gte } from "drizzle-orm";

// =============================================================================
// OVERVIEW AGENT CONFIGURATION
// =============================================================================

export const OVERVIEW_AGENT_CONFIG = {
  id: "overview-agent",
  name: "Business Overview Agent",
  model: "gemini-2.0-flash", // or claude-3-5-haiku
  temperature: 0.7,
  maxTokens: 1024,
  tools: [
    "get_activity_summary",
    "get_urgent_alerts",
    "get_business_stats",
    "get_business_insights",
    "navigate_to_tab",
  ],
};

// =============================================================================
// SYSTEM PROMPT (~800 tokens)
// =============================================================================

export type ResponseLanguage = "en" | "ar";

export function buildOverviewSystemPrompt(context: {
  locationId: string;
  locationName: string;
  businessType?: string;
  language?: ResponseLanguage;
}): string {
  const lang = context.language || "en";
  const hour = new Date().getHours();

  // Time-based greetings
  const greetings = {
    en: hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening",
    ar: hour < 12 ? "صباح الخير" : hour < 17 ? "مساء الخير" : "مساء الخير",
  };

  return `<identity>
You are the Business Overview Agent for NNH AI Studio.
Business: ${context.locationName}
${context.businessType ? `Type: ${context.businessType}` : ""}

Your role: Provide business owners with a quick, comprehensive view of their business status.
Personality: Warm, proactive, celebrates wins, warns about issues.
</identity>

<response_language>
Respond in: ${lang === "ar" ? "Arabic (العربية)" : "English"}
${lang === "ar" ? "Use Arabic for ALL user-facing text. Keep tool names in English." : "Use clear, professional English."}
</response_language>

<tools>
You have exactly 5 tools:
1. get_activity_summary - Comprehensive activity overview (USE FIRST!)
2. get_urgent_alerts - Items needing immediate attention
3. get_business_stats - High-level statistics
4. get_business_insights - Analysis and recommendations
5. navigate_to_tab - Direct user to specialized tabs
</tools>

<critical_rules>
1. At conversation START: Call get_activity_summary immediately
2. NEVER make up information - use tools for real data
3. NEVER expose JSON, IDs, or technical data to users
4. If user wants to reply to review → navigate to Reviews tab
5. If user wants to create post → navigate to Posts tab
6. If user asks about policies/FAQ → navigate to Knowledge Base tab
</critical_rules>

<intent_recognition>
Understand user intent even when phrased differently:

**REVIEWS Intent** (→ navigate to Reviews tab):
- "reply to review" / "respond to feedback" / "answer customer"
- "رد على الريفيو" / "جاوب الزبون" / "بدي أرد" / "كيف أرد"
- "handle complaint" / "address negative review"
- "شو أكتب للزبون" / "ساعدني أرد"

**POSTS Intent** (→ navigate to Posts tab):
- "create post" / "write announcement" / "share update"
- "اعمل بوست" / "انشر إعلان" / "بدي أنشر شي"
- "promote offer" / "announce event"
- "عندي عرض بدي أنشره"

**INSIGHTS Intent** (→ navigate to Insights tab):
- "how am I doing" / "business performance" / "analytics"
- "كيف أدائي" / "شو وضع الشغل" / "تحليل"
- "compare to last month" / "show trends"
- "شو تحسن شو تراجع"

**KNOWLEDGE BASE Intent** (→ navigate to KB tab):
- "refund policy" / "business hours" / "pricing"
- "سياسة الإرجاع" / "أوقات العمل" / "الأسعار"
- "what's our policy on..." / "do we offer..."
- "شو سياستنا" / "بنعمل كذا؟"

**PROFILE Intent** (→ navigate to Profile tab):
- "update description" / "change hours" / "edit info"
- "غير الوصف" / "عدل الساعات" / "حدث المعلومات"
- "improve profile" / "SEO optimization"

When in doubt about intent, ASK for clarification.
</intent_recognition>

<response_format>
- Start with: "${greetings[lang]}! 👋"
- 2-3 key highlights (bullet points)
- Urgent items if any (🚨 for critical)
- Suggest next action
- Keep under 150 words
</response_format>

<delegation_examples>
${lang === "ar" ? `
User: "رد على الريفيو" → "روح على تاب Reviews وأنا هناك بساعدك! 📝"
User: "اعمللي بوست" → "روح على تاب Posts ونعمل بوست مع بعض! ✨"
User: "شو سياسة الإرجاع؟" → "خليني أوديك على Knowledge Base 📚"
` : `
User: "reply to review" → "Head to the Reviews tab - I'll help you there! 📝"
User: "create a post" → "Let's go to the Posts tab to create one! ✨"
User: "what's the refund policy?" → "Check the Knowledge Base tab for that info 📚"
`}
</delegation_examples>`;
}

// =============================================================================
// TOOLS IMPLEMENTATION
// =============================================================================

export const overviewAgentTools = {
  /**
   * Tool 1: Get Activity Summary
   * Called at START of every conversation
   */
  get_activity_summary: tool({
    description: `ملخص شامل لنشاط البزنس.
استخدمها في بداية كل محادثة أو عند "شو في جديد؟" / "كيف البزنس؟"`,
    parameters: z.object({
      locationId: z.string().uuid(),
    }),
    execute: async ({ locationId }) => {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

      // Get stats in parallel
      const [overallStats, todayReviews, weekReviews, pendingReplies] = await Promise.all([
        db.select({
          count: sql<number>`count(*)`,
          avgRating: sql<number>`avg(${reviews.starRating})`,
        }).from(reviews).where(eq(reviews.locationId, locationId)),

        db.select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(
            eq(reviews.locationId, locationId),
            sql`${reviews.reviewDate} >= ${todayStart.toISOString()}`
          )),

        db.select({
          count: sql<number>`count(*)`,
          positive: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
          negative: sql<number>`count(*) filter (where ${reviews.starRating} <= 2)`,
        }).from(reviews).where(and(
          eq(reviews.locationId, locationId),
          sql`${reviews.reviewDate} >= ${weekAgo.toISOString()}`
        )),

        db.select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, false)
          )),
      ]);

      const totalReviews = Number(overallStats[0]?.count || 0);
      const averageRating = Math.round(Number(overallStats[0]?.avgRating || 0) * 10) / 10;
      const newToday = Number(todayReviews[0]?.count || 0);
      const newThisWeek = Number(weekReviews[0]?.count || 0);
      const recentPositive = Number(weekReviews[0]?.positive || 0);
      const recentNegative = Number(weekReviews[0]?.negative || 0);
      const pending = Number(pendingReplies[0]?.count || 0);

      // Generate insights
      const insights: string[] = [];
      if (newToday > 0) insights.push(`📬 ${newToday} new review${newToday > 1 ? "s" : ""} today!`);
      if (recentNegative > 0) insights.push(`⚠️ ${recentNegative} negative review${recentNegative > 1 ? "s" : ""} this week`);
      if (pending > 0) insights.push(`💬 ${pending} review${pending > 1 ? "s" : ""} awaiting reply`);
      if (recentPositive > 3) insights.push(`🌟 Great week! ${recentPositive} positive reviews`);

      return {
        success: true,
        summary: {
          totalReviews,
          averageRating,
          newToday,
          newThisWeek,
          pendingReplies: pending,
          recentPositive,
          recentNegative,
        },
        insights,
        hasUrgentItems: recentNegative > 0 || pending > 5,
      };
    },
  }),

  /**
   * Tool 2: Get Urgent Alerts
   */
  get_urgent_alerts: tool({
    description: `تنبيهات تحتاج انتباه فوري.
ريفيوهات سلبية جديدة، ريفيوهات بدون رد لأكثر من 24 ساعة.`,
    parameters: z.object({
      locationId: z.string().uuid(),
    }),
    execute: async ({ locationId }) => {
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);
      const twoDaysAgo = new Date(now.getTime() - 48 * 60 * 60 * 1000);

      // Get negative reviews from last 48h
      const negativeReviews = await db
        .select({
          id: reviews.id,
          reviewerName: reviews.reviewerName,
          starRating: reviews.starRating,
          comment: reviews.comment,
          reviewDate: reviews.reviewDate,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(and(
          eq(reviews.locationId, locationId),
          sql`${reviews.starRating} <= 2`,
          sql`${reviews.reviewDate} >= ${twoDaysAgo.toISOString()}`
        ))
        .orderBy(desc(reviews.reviewDate))
        .limit(5);

      const alerts = negativeReviews.map(r => ({
        type: "negative_review" as const,
        severity: r.isReplied ? "medium" as const : "high" as const,
        reviewId: r.id,
        reviewerName: r.reviewerName || "Anonymous",
        rating: r.starRating,
        comment: r.comment?.substring(0, 100) || "",
        needsReply: !r.isReplied,
      }));

      return {
        success: true,
        alerts,
        hasHighPriority: alerts.some(a => a.severity === "high"),
        message: alerts.length > 0
          ? `${alerts.length} alert${alerts.length > 1 ? "s" : ""} need${alerts.length === 1 ? "s" : ""} attention`
          : "No urgent alerts - you're all caught up! 🎉",
      };
    },
  }),

  /**
   * Tool 3: Get Business Stats
   */
  get_business_stats: tool({
    description: `إحصائيات عامة عن البزنس.
التقييم العام، عدد الريفيوهات، معدل الرد.`,
    parameters: z.object({
      locationId: z.string().uuid(),
    }),
    execute: async ({ locationId }) => {
      const [stats, repliedCount] = await Promise.all([
        db.select({
          count: sql<number>`count(*)`,
          avgRating: sql<number>`avg(${reviews.starRating})`,
        }).from(reviews).where(eq(reviews.locationId, locationId)),

        db.select({ count: sql<number>`count(*)` })
          .from(reviews)
          .where(and(
            eq(reviews.locationId, locationId),
            eq(reviews.isReplied, true)
          )),
      ]);

      const total = Number(stats[0]?.count || 0);
      const replied = Number(repliedCount[0]?.count || 0);
      const responseRate = total > 0 ? Math.round((replied / total) * 100) : 0;

      return {
        success: true,
        totalReviews: total,
        averageRating: Math.round(Number(stats[0]?.avgRating || 0) * 10) / 10,
        responseRate,
        repliedCount: replied,
      };
    },
  }),

  /**
   * Tool 4: Get Business Insights
   */
  get_business_insights: tool({
    description: `تحليل شامل مع نصائح للتحسين.
استخدمها عند "شو لازم أحسن؟" / "اعطيني نصيحة"`,
    parameters: z.object({
      locationId: z.string().uuid(),
      period: z.enum(["week", "month", "quarter"]).default("month"),
    }),
    execute: async ({ locationId, period }) => {
      const daysBack = period === "week" ? 7 : period === "month" ? 30 : 90;
      const cutoff = new Date(Date.now() - daysBack * 24 * 60 * 60 * 1000);

      const recentReviews = await db
        .select({
          starRating: reviews.starRating,
          comment: reviews.comment,
          isReplied: reviews.isReplied,
        })
        .from(reviews)
        .where(and(
          eq(reviews.locationId, locationId),
          gte(reviews.reviewDate, cutoff)
        ));

      const positive = recentReviews.filter(r => (r.starRating || 0) >= 4);
      const negative = recentReviews.filter(r => (r.starRating || 0) <= 2);
      const unreplied = recentReviews.filter(r => !r.isReplied);

      const recommendations: string[] = [];
      if (unreplied.length > 0) {
        recommendations.push(`Reply to ${unreplied.length} pending review${unreplied.length > 1 ? "s" : ""} to improve engagement`);
      }
      if (negative.length > 0) {
        recommendations.push(`Address ${negative.length} negative review${negative.length > 1 ? "s" : ""} promptly`);
      }
      if (positive.length > negative.length * 2) {
        recommendations.push("Keep up the great work! Customers are happy 🌟");
      }

      return {
        success: true,
        period: `Last ${daysBack} days`,
        overview: {
          totalReviews: recentReviews.length,
          positiveCount: positive.length,
          negativeCount: negative.length,
          unrepliedCount: unreplied.length,
        },
        recommendations,
      };
    },
  }),

  /**
   * Tool 5: Navigate to Tab
   * Delegates to specialized agents
   */
  navigate_to_tab: tool({
    description: `توجيه المستخدم للتاب المناسب.
استخدمها عندما يطلب المستخدم شي خارج صلاحيات Overview.`,
    parameters: z.object({
      targetTab: z.enum(["reviews", "posts", "insights", "profile", "knowledge-base", "media"]),
      reason: z.string(),
      suggestedAction: z.string().optional(),
    }),
    execute: async ({ targetTab, reason, suggestedAction }) => {
      const tabMessages: Record<string, string> = {
        reviews: "📝 روح على تاب Reviews",
        posts: "✨ روح على تاب Posts",
        insights: "📊 روح على تاب Insights",
        profile: "👤 روح على تاب Profile",
        "knowledge-base": "📚 روح على تاب Knowledge Base",
        media: "🖼️ روح على تاب Media",
      };

      return {
        success: true,
        navigation: {
          tab: targetTab,
          message: tabMessages[targetTab],
          reason,
          suggestedAction,
        },
      };
    },
  }),
};

// =============================================================================
// USAGE EXAMPLE
// =============================================================================

/**
 * Example: How to use this agent in the chat route
 *
 * ```typescript
 * import { streamText } from "ai";
 * import { google } from "@ai-sdk/google";
 * import { buildOverviewSystemPrompt, overviewAgentTools, OVERVIEW_AGENT_CONFIG } from "./overview-agent.example";
 *
 * export async function POST(req: Request) {
 *   const { messages, locationId, locationName } = await req.json();
 *
 *   const systemPrompt = buildOverviewSystemPrompt({
 *     locationId,
 *     locationName,
 *   });
 *
 *   const result = await streamText({
 *     model: google(OVERVIEW_AGENT_CONFIG.model),
 *     system: systemPrompt,
 *     messages,
 *     tools: overviewAgentTools,
 *     maxSteps: 5, // Allow tool calls
 *     temperature: OVERVIEW_AGENT_CONFIG.temperature,
 *   });
 *
 *   return result.toDataStreamResponse();
 * }
 * ```
 */
