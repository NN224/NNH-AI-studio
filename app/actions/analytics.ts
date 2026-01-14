"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  agentInteractions,
  locations,
  businessDna,
  dnaPerformanceMetrics,
  knowledgeBase,
  learnedPatterns,
  messages,
  googleAccounts,
} from "@/lib/db/schema";
import {
  eq,
  desc,
  and,
  gte,
  sql,
  count,
  avg,
  isNotNull,
  isNull,
  inArray,
} from "drizzle-orm";
import { generateEmbedding } from "@/lib/ai/embeddings";
import { randomUUID } from "crypto";

// Types for analytics
export interface InteractionMetrics {
  totalInteractions: number;
  averageResponseTime: number;
  satisfactionRate: number;
  approvalRate: number;
  engagementLevel: { low: number; medium: number; high: number };
  topToolsUsed: Array<{ tool: string; count: number }>;
  conversionRate: number;
}

export interface KnowledgeBaseMetrics {
  totalEntries: number;
  usageCount: number;
  effectivenessScore: number;
  topUsedEntries: Array<{ id: string; question: string; usage: number }>;
}

export interface PerformanceTrends {
  daily: Array<{
    date: string;
    interactions: number;
    satisfaction: number;
    responseTime: number;
  }>;
  weekly: Array<{
    week: string;
    interactions: number;
    satisfaction: number;
    responseTime: number;
  }>;
}

// Action: Track Agent Interaction
const trackInteractionSchema = z.object({
  chatId: z.string().uuid(),
  locationId: z.string().uuid(),
  interactionType: z.enum(["chat", "tool_execution", "approval"]),
  responseTime: z.number().optional(),
  toolCallsUsed: z.array(z.string()).optional(),
  knowledgeBaseEntries: z.array(z.string()).optional(),
  userFeedback: z.enum(["thumbs_up", "thumbs_down"]).optional(),
  feedbackComment: z.string().optional(),
  approvalsRequested: z.number().optional(),
  approvalsGranted: z.number().optional(),
  approvalsRejected: z.number().optional(),
  satisfactionScore: z.number().min(1).max(5).optional(),
  engagementLevel: z.enum(["low", "medium", "high"]).optional(),
  conversionAction: z.string().optional(),
  conversionValue: z.number().optional(),
});

export const trackInteractionAction = createSafeAction(
  trackInteractionSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify ownership with database-level check
      const location = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (location.length === 0) {
        throw new Error("Location not found or access denied");
      }

      // Track the interaction
      const sessionId = randomUUID();

      await db.insert(agentInteractions).values({
        chatId: input.chatId,
        locationId: input.locationId,
        sessionId,
        interactionType: input.interactionType,
        responseTime: input.responseTime,
        toolCallsUsed: input.toolCallsUsed || [],
        knowledgeBaseEntries: input.knowledgeBaseEntries || [],
        userFeedback: input.userFeedback || null,
        feedbackComment: input.feedbackComment || null,
        approvalsRequested: input.approvalsRequested || 0,
        approvalsGranted: input.approvalsGranted || 0,
        approvalsRejected: input.approvalsRejected || 0,
        satisfactionScore: input.satisfactionScore || null,
        engagementLevel: input.engagementLevel || null,
        conversionAction: input.conversionAction || null,
        conversionValue: input.conversionValue || null,
      });

      // Update DNA performance metrics if satisfaction score provided
      if (input.satisfactionScore) {
        const dna = await db.query.businessDna.findFirst({
          where: eq(businessDna.locationId, input.locationId),
        });

        if (dna) {
          await db.insert(dnaPerformanceMetrics).values({
            dnaId: dna.id,
            metricType: "satisfaction",
            metricValue: input.satisfactionScore,
            period: "daily",
            recordedAt: new Date(),
          });
        }
      }

      return {
        success: true,
        sessionId,
        message: "Interaction tracked successfully",
      };
    } catch (error) {
      console.error("❌ [Track Interaction] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// Action: Update Interaction Feedback
// Supports both interactionId (direct) and chatId (finds latest interaction)
const updateFeedbackSchema = z
  .object({
    interactionId: z.string().uuid().optional(),
    chatId: z.string().uuid().optional(),
    feedback: z.enum(["thumbs_up", "thumbs_down"]),
    comment: z.string().max(500).optional(),
  })
  .refine((data) => data.interactionId || data.chatId, {
    message: "Either interactionId or chatId must be provided",
  });

export const updateInteractionFeedbackAction = createSafeAction(
  updateFeedbackSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Build query to find interaction with ownership check
      let interaction:
        | {
            id: string;
            chatId: string;
            locationId: string;
            toolCallsUsed: string[] | null;
          }
        | undefined;

      if (input.interactionId) {
        // Direct lookup by interaction ID with ownership check
        const result = await db
          .select({
            id: agentInteractions.id,
            chatId: agentInteractions.chatId,
            locationId: agentInteractions.locationId,
            toolCallsUsed: agentInteractions.toolCallsUsed,
          })
          .from(agentInteractions)
          .innerJoin(locations, eq(agentInteractions.locationId, locations.id))
          .where(
            and(
              eq(agentInteractions.id, input.interactionId),
              accountIds.length > 0
                ? inArray(locations.accountId, accountIds)
                : eq(locations.id, ""),
            ),
          )
          .limit(1);

        if (result[0]) {
          interaction = {
            ...result[0],
            toolCallsUsed: result[0].toolCallsUsed as string[] | null,
          };
        }
      } else if (input.chatId) {
        // Find the most recent interaction for this chat with ownership check
        const result = await db
          .select({
            id: agentInteractions.id,
            chatId: agentInteractions.chatId,
            locationId: agentInteractions.locationId,
            toolCallsUsed: agentInteractions.toolCallsUsed,
          })
          .from(agentInteractions)
          .innerJoin(locations, eq(agentInteractions.locationId, locations.id))
          .where(
            and(
              eq(agentInteractions.chatId, input.chatId),
              accountIds.length > 0
                ? inArray(locations.accountId, accountIds)
                : eq(locations.id, ""),
            ),
          )
          .orderBy(desc(agentInteractions.createdAt))
          .limit(1);

        if (result[0]) {
          interaction = {
            ...result[0],
            toolCallsUsed: result[0].toolCallsUsed as string[] | null,
          };
        }
      }

      if (!interaction) {
        throw new Error("Interaction not found or access denied");
      }

      // Update feedback
      const satisfactionScore = input.feedback === "thumbs_up" ? 5 : 1;

      await db
        .update(agentInteractions)
        .set({
          userFeedback: input.feedback,
          feedbackComment: input.comment || null,
          satisfactionScore,
          updatedAt: new Date(),
        })
        .where(eq(agentInteractions.id, interaction.id));

      // Update DNA performance metrics
      const dna = await db.query.businessDna.findFirst({
        where: eq(businessDna.locationId, interaction.locationId),
      });

      if (dna) {
        await db.insert(dnaPerformanceMetrics).values({
          dnaId: dna.id,
          metricType: "satisfaction",
          metricValue: satisfactionScore,
          period: "daily",
          recordedAt: new Date(),
        });
      }

      // ========================================
      // SELF-LEARNING: Extract patterns from thumbs_up feedback
      // ========================================
      if (input.feedback === "thumbs_up") {
        try {
          // Get the chat messages to extract Q&A pattern
          const chatMessages = await db
            .select({
              role: messages.role,
              content: messages.content,
              toolCalls: messages.toolCalls,
            })
            .from(messages)
            .where(eq(messages.chatId, interaction.chatId))
            .orderBy(desc(messages.createdAt))
            .limit(10); // Get last 10 messages

          // Find the user question and assistant answer pair
          const userMessages = chatMessages.filter(
            (m) => m.role === "user" && m.content,
          );
          const assistantMessages = chatMessages.filter(
            (m) => m.role === "assistant" && m.content,
          );

          if (userMessages.length > 0 && assistantMessages.length > 0) {
            const userQuestion = userMessages[0].content;
            const assistantAnswer = assistantMessages[0].content;

            // Skip if question is too short (greetings, etc.)
            if (
              userQuestion &&
              userQuestion.length > 10 &&
              assistantAnswer &&
              assistantAnswer.length > 20
            ) {
              // Extract tools used from the interaction
              const toolsUsed = interaction.toolCallsUsed || [];

              // Check for similar existing pattern using embedding similarity
              const questionEmbedding = await generateEmbedding(userQuestion);
              const embeddingVector = `[${questionEmbedding.join(",")}]`;

              // Vector queries use AI-generated embeddings (safe, not user input)
              // Security: embeddingVector is a numeric array from AI model, not raw user input
              const similarPatterns = await db
                .select({
                  id: learnedPatterns.id,
                  questionPattern: learnedPatterns.questionPattern,
                  successCount: learnedPatterns.successCount,
                  similarity: sql<number>`1 - (${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector)`,
                })
                .from(learnedPatterns)
                .where(
                  and(
                    eq(learnedPatterns.locationId, interaction.locationId),
                    isNotNull(learnedPatterns.questionEmbedding),
                    sql`1 - (${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector) > 0.85`,
                  ),
                )
                .orderBy(
                  sql`${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector`,
                )
                .limit(1);

              if (similarPatterns.length > 0) {
                // Update existing pattern - increment success count
                await db
                  .update(learnedPatterns)
                  .set({
                    successCount: sql`coalesce(${learnedPatterns.successCount}, 0) + 1`,
                    lastUsedAt: new Date(),
                    updatedAt: new Date(),
                    // Update answer if this one is longer/better
                    ...(assistantAnswer.length > 100
                      ? { goodAnswer: assistantAnswer }
                      : {}),
                  })
                  .where(eq(learnedPatterns.id, similarPatterns[0].id));
              } else {
                // Create new pattern
                await db.insert(learnedPatterns).values({
                  locationId: interaction.locationId,
                  questionPattern: userQuestion,
                  questionEmbedding,
                  goodAnswer: assistantAnswer,
                  toolsUsed: toolsUsed as string[],
                  sourceType: "thumbs_up",
                  sourceChatId: interaction.chatId,
                  successCount: 1,
                  lastUsedAt: new Date(),
                });
              }
            }
          }
        } catch {
          // Don't fail the feedback update if learning fails
        }
      }

      return {
        success: true,
        message: "Feedback updated successfully",
      };
    } catch (error) {
      console.error("❌ [Update Feedback] Failed", {
        requestId,
        userId: user.id,
        interactionId: input.interactionId,
        chatId: input.chatId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// Action: Get Analytics Overview
const getAnalyticsSchema = z.object({
  locationId: z.string().uuid(),
  period: z.enum(["7d", "30d", "90d"]).default("30d"),
});

export const getAnalyticsAction = createSafeAction(
  getAnalyticsSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify ownership with database-level check and get location data
      const locationResult = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
        })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (locationResult.length === 0) {
        throw new Error("Location not found or access denied");
      }

      const location = locationResult[0];

      // Calculate date range
      const now = new Date();
      const days = input.period === "7d" ? 7 : input.period === "30d" ? 30 : 90;
      const startDate = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

      // Get interaction metrics
      const interactions = await db
        .select({
          total: count(),
          avgResponseTime: avg(agentInteractions.responseTime),
          satisfactionRate: sql<number>`ROUND(AVG(CASE WHEN user_feedback = 'thumbs_up' THEN 100 WHEN user_feedback = 'thumbs_down' THEN 0 ELSE NULL END)::numeric, 2)`,
          approvalRate: sql<number>`ROUND((CASE WHEN SUM(approvals_requested) > 0 THEN (SUM(approvals_granted)::float / SUM(approvals_requested) * 100) ELSE 0 END)::numeric, 2)`,
          conversionRate: sql<number>`ROUND((CASE WHEN COUNT(*) > 0 THEN (COUNT(CASE WHEN conversion_action IS NOT NULL THEN 1 END)::float / COUNT(*) * 100) ELSE 0 END)::numeric, 2)`,
        })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, startDate),
          ),
        );

      const metrics = interactions[0];

      // Get engagement breakdown
      const engagement = await db
        .select({
          level: agentInteractions.engagementLevel,
          count: count(),
        })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, startDate),
            isNotNull(agentInteractions.engagementLevel),
          ),
        )
        .groupBy(agentInteractions.engagementLevel);

      // Get top tools used
      const tools = await db
        .select({
          tool: sql<string>`UNNEST(tool_calls_used)`,
          count: count(),
        })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, startDate),
            sql`array_length(tool_calls_used, 1) > 0`,
          ),
        )
        .groupBy(sql`UNNEST(tool_calls_used)`)
        .orderBy(desc(count()))
        .limit(5);

      // Get daily trends
      const dailyTrends = await db
        .select({
          date: sql<string>`DATE(created_at)`,
          interactions: count(),
          avgResponseTime: avg(agentInteractions.responseTime),
          satisfaction: sql<number>`ROUND(AVG(CASE WHEN user_feedback = 'thumbs_up' THEN 100 WHEN user_feedback = 'thumbs_down' THEN 0 ELSE NULL END)::numeric, 2)`,
        })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, startDate),
          ),
        )
        .groupBy(sql`DATE(created_at)`)
        .orderBy(sql`DATE(created_at)`);

      // Get knowledge base metrics
      const kbMetrics = await getKnowledgeBaseMetrics(
        db,
        input.locationId,
        startDate,
      );

      // Compile results
      const result: InteractionMetrics & {
        knowledgeBase: KnowledgeBaseMetrics;
        trends: PerformanceTrends;
      } = {
        totalInteractions: Number(metrics.total) || 0,
        averageResponseTime: Math.round(Number(metrics.avgResponseTime) || 0),
        satisfactionRate: Number(metrics.satisfactionRate) || 0,
        approvalRate: Number(metrics.approvalRate) || 0,
        engagementLevel: {
          low: engagement.find((e) => e.level === "low")?.count || 0,
          medium: engagement.find((e) => e.level === "medium")?.count || 0,
          high: engagement.find((e) => e.level === "high")?.count || 0,
        },
        topToolsUsed: tools.map((t) => ({
          tool: t.tool,
          count: Number(t.count),
        })),
        conversionRate: Number(metrics.conversionRate) || 0,
        knowledgeBase: kbMetrics,
        trends: {
          daily: dailyTrends.map((d) => ({
            date: d.date,
            interactions: Number(d.interactions),
            satisfaction: Number(d.satisfaction) || 0,
            responseTime: Math.round(Number(d.avgResponseTime) || 0),
          })),
          weekly: [], // TODO: Implement weekly aggregation
        },
      };

      return {
        success: true,
        data: result,
        period: input.period,
        locationName: location.locationName,
      };
    } catch (error) {
      console.error("❌ [Get Analytics] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// Action: Get Self-Optimization Suggestions
const getOptimizationSuggestionsSchema = z.object({
  locationId: z.string().uuid(),
});

export const getOptimizationSuggestionsAction = createSafeAction(
  getOptimizationSuggestionsSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify ownership with database-level check
      const locationResult = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (locationResult.length === 0) {
        throw new Error("Location not found or access denied");
      }

      // Get business DNA for the location
      const locationDna = await db.query.businessDna.findFirst({
        where: eq(businessDna.locationId, input.locationId),
      });

      const suggestions: Array<{
        type: "performance" | "engagement" | "conversion" | "knowledge_base";
        priority: "high" | "medium" | "low";
        title: string;
        description: string;
        action: string;
        impact: string;
      }> = [];

      // Analyze recent performance (last 30 days)
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

      const recentMetrics = await db
        .select({
          satisfactionRate: sql<number>`ROUND(AVG(CASE WHEN user_feedback = 'thumbs_up' THEN 100 WHEN user_feedback = 'thumbs_down' THEN 0 ELSE NULL END)::numeric, 2)`,
          avgResponseTime: avg(agentInteractions.responseTime),
          approvalRate: sql<number>`ROUND((CASE WHEN SUM(approvals_requested) > 0 THEN (SUM(approvals_granted)::float / SUM(approvals_requested) * 100) ELSE 0 END)::numeric, 2)`,
          totalInteractions: count(),
        })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, thirtyDaysAgo),
          ),
        );

      const metrics = recentMetrics[0];

      // Check satisfaction rate
      if (Number(metrics.satisfactionRate) < 70) {
        suggestions.push({
          type: "performance",
          priority: "high",
          title: "Low Satisfaction Rate Detected",
          description: `Your current satisfaction rate is ${Number(metrics.satisfactionRate)}%, below the recommended 70%.`,
          action:
            "Review recent negative feedback and adjust your Business DNA voice tone or response templates.",
          impact:
            "Improving satisfaction can increase customer loyalty and positive reviews.",
        });
      }

      // Check response time
      if (metrics.avgResponseTime && Number(metrics.avgResponseTime) > 3000) {
        suggestions.push({
          type: "performance",
          priority: "medium",
          title: "Slow Response Times",
          description: `Average response time is ${Math.round(Number(metrics.avgResponseTime) / 1000)}s, which may impact user experience.`,
          action:
            "Consider optimizing your Knowledge Base entries for faster retrieval and reduce tool complexity.",
          impact: "Faster responses improve user engagement and satisfaction.",
        });
      }

      // Check approval rate
      if (Number(metrics.approvalRate) < 80) {
        suggestions.push({
          type: "engagement",
          priority: "high",
          title: "Low Approval Rate",
          description: `Only ${Number(metrics.approvalRate)}% of suggested actions are being approved.`,
          action:
            "Review rejected suggestions and adjust your Business DNA rules to better match your preferences.",
          impact:
            "Higher approval rates mean more efficient workflow management.",
        });
      }

      // Check interaction frequency
      if (Number(metrics.totalInteractions) < 10) {
        suggestions.push({
          type: "engagement",
          priority: "medium",
          title: "Low Usage Frequency",
          description:
            "The AI Agent has been used less than 10 times in the last 30 days.",
          action:
            "Try using the Agent for daily review management, post creation, and customer insights.",
          impact:
            "Regular usage helps the AI learn your preferences and provide better assistance.",
        });
      }

      // Check Knowledge Base
      if (locationDna) {
        const kbCount = await db
          .select({ count: count() })
          .from(knowledgeBase)
          .where(eq(knowledgeBase.dnaId, locationDna.id));

        if (kbCount[0].count < 5) {
          suggestions.push({
            type: "knowledge_base",
            priority: "medium",
            title: "Limited Knowledge Base",
            description: `You have ${kbCount[0].count} entries in your Knowledge Base.`,
            action:
              "Add more Q&A entries about your business services, policies, and frequently asked questions.",
            impact:
              "A richer Knowledge Base helps the AI provide more accurate and helpful responses.",
          });
        }
      }

      // Check for conversion opportunities
      const conversions = await db
        .select({ count: count() })
        .from(agentInteractions)
        .where(
          and(
            eq(agentInteractions.locationId, input.locationId),
            gte(agentInteractions.createdAt, thirtyDaysAgo),
            isNull(agentInteractions.conversionAction),
          ),
        );

      if (
        Number(conversions[0].count) >
        Number(metrics.totalInteractions) * 0.8
      ) {
        suggestions.push({
          type: "conversion",
          priority: "low",
          title: "Missed Conversion Opportunities",
          description: "Most interactions are not leading to concrete actions.",
          action:
            "Try using the Agent to create posts, reply to reviews, or analyze customer feedback more regularly.",
          impact: "Converting insights into actions drives business growth.",
        });
      }

      return {
        success: true,
        suggestions,
        summary: {
          totalSuggestions: suggestions.length,
          highPriority: suggestions.filter((s) => s.priority === "high").length,
          mediumPriority: suggestions.filter((s) => s.priority === "medium")
            .length,
          lowPriority: suggestions.filter((s) => s.priority === "low").length,
        },
      };
    } catch (error) {
      console.error("❌ [Get Optimization Suggestions] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// Helper function to get Knowledge Base metrics
async function getKnowledgeBaseMetrics(
  db: typeof import("@/lib/db").db,
  locationId: string,
  startDate: Date,
): Promise<KnowledgeBaseMetrics> {
  // Get DNA for the location
  const dna = await db.query.businessDna.findFirst({
    where: eq(businessDna.locationId, locationId),
    with: {
      knowledgeBase: true,
    },
  });

  if (!dna) {
    return {
      totalEntries: 0,
      usageCount: 0,
      effectivenessScore: 0,
      topUsedEntries: [],
    };
  }

  // Get KB usage from interactions
  const usage = await db
    .select({
      entries: agentInteractions.knowledgeBaseEntries,
      count: count(),
    })
    .from(agentInteractions)
    .where(
      and(
        eq(agentInteractions.locationId, locationId),
        gte(agentInteractions.createdAt, startDate),
        sql`array_length(knowledge_base_entries, 1) > 0`,
      ),
    );

  // Calculate effectiveness based on feedback when KB was used
  const effectiveness = await db
    .select({
      score: sql<number>`ROUND(AVG(CASE WHEN user_feedback = 'thumbs_up' THEN 100 WHEN user_feedback = 'thumbs_down' THEN 0 ELSE NULL END)::numeric, 2)`,
    })
    .from(agentInteractions)
    .where(
      and(
        eq(agentInteractions.locationId, locationId),
        gte(agentInteractions.createdAt, startDate),
        sql`array_length(knowledge_base_entries, 1) > 0`,
        isNotNull(agentInteractions.userFeedback),
      ),
    );

  // Extract top used entries
  const allEntries: string[] = [];
  usage.forEach((u) => {
    if (u.entries) {
      allEntries.push(...(u.entries as string[]));
    }
  });

  const entryCounts = new Map<string, number>();
  allEntries.forEach((entryId) => {
    entryCounts.set(entryId, (entryCounts.get(entryId) || 0) + 1);
  });

  const topEntries = Array.from(entryCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5)
    .map(([id, count]) => {
      const kbEntry = (
        dna.knowledgeBase as unknown as Array<{ id: string; question: string }>
      )?.find((kb) => kb.id === id);
      return {
        id,
        question: kbEntry?.question || "Unknown",
        usage: count,
      };
    });

  return {
    totalEntries: (dna.knowledgeBase as unknown as Array<unknown>)?.length || 0,
    usageCount: usage.reduce((sum, u) => sum + Number(u.count), 0),
    effectivenessScore: Number(effectiveness[0]?.score) || 0,
    topUsedEntries: topEntries,
  };
}

// ============================================
// Agent Stats Action (for EmptyChatState)
// ============================================

const getAgentStatsSchema = z.object({
  locationId: z.string().uuid(),
});

export interface AgentStats {
  rating: number;
  totalReviews: number;
  totalPosts: number;
  pendingReplies: number;
  ratingChange: number;
  positiveUnreplied: number;
  negativeUnreplied: number;
  neutralUnreplied: number;
  newReviewsThisWeek: number;
}

/**
 * Get agent statistics for a location
 * Used by the EmptyChatState component
 */
export const getAgentStatsAction = createSafeAction(
  getAgentStatsSchema,
  async (input, ctx) => {
    const { db, user, requestId } = ctx;
    const startTime = Date.now();

    try {
      // Import reviews and posts schema
      const { reviews, posts } = await import("@/lib/db/schema");
      const { lt } = await import("drizzle-orm");

      // Get user's google account IDs for ownership check
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      // Verify ownership and get location data
      const locationResult = await db
        .select({
          id: locations.id,
          locationName: locations.locationName,
          averageRating: locations.averageRating,
          totalReviewCount: locations.totalReviewCount,
        })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (locationResult.length === 0) {
        throw new Error("Location not found or access denied");
      }

      const location = locationResult[0];

      const now = new Date();
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      const twoWeeksAgo = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);

      // Get total reviews count
      const totalReviewsResult = await db
        .select({ count: count() })
        .from(reviews)
        .where(eq(reviews.locationId, input.locationId));

      // Get total posts count
      const totalPostsResult = await db
        .select({ count: count() })
        .from(posts)
        .where(eq(posts.locationId, input.locationId));

      // Get pending replies breakdown
      const pendingStats = await db
        .select({
          total: count(),
          positive: sql<number>`count(*) filter (where ${reviews.starRating} >= 4)`,
          negative: sql<number>`count(*) filter (where ${reviews.starRating} <= 2)`,
          neutral: sql<number>`count(*) filter (where ${reviews.starRating} = 3)`,
        })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, input.locationId),
            eq(reviews.isReplied, false),
          ),
        );

      // Get new reviews this week
      const newThisWeek = await db
        .select({ count: count() })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, input.locationId),
            gte(reviews.reviewDate, weekAgo),
          ),
        );

      // Calculate rating change (this week vs last week)
      const thisWeekRating = await db
        .select({ avgRating: avg(reviews.starRating) })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, input.locationId),
            gte(reviews.reviewDate, weekAgo),
          ),
        );

      const lastWeekRating = await db
        .select({ avgRating: avg(reviews.starRating) })
        .from(reviews)
        .where(
          and(
            eq(reviews.locationId, input.locationId),
            gte(reviews.reviewDate, twoWeeksAgo),
            lt(reviews.reviewDate, weekAgo),
          ),
        );

      const currentAvg = Number(thisWeekRating[0]?.avgRating) || 0;
      const previousAvg = Number(lastWeekRating[0]?.avgRating) || 0;
      const ratingChange = previousAvg > 0 ? currentAvg - previousAvg : 0;

      // Build stats response
      const stats: AgentStats = {
        rating: Number(location.averageRating) || 0,
        totalReviews:
          Number(totalReviewsResult[0]?.count) ||
          location.totalReviewCount ||
          0,
        totalPosts: Number(totalPostsResult[0]?.count) || 0,
        pendingReplies: Number(pendingStats[0]?.total) || 0,
        positiveUnreplied: Number(pendingStats[0]?.positive) || 0,
        negativeUnreplied: Number(pendingStats[0]?.negative) || 0,
        neutralUnreplied: Number(pendingStats[0]?.neutral) || 0,
        ratingChange: Math.round(ratingChange * 10) / 10,
        newReviewsThisWeek: Number(newThisWeek[0]?.count) || 0,
      };

      return {
        stats,
        location: {
          id: location.id,
          name: location.locationName,
        },
      };
    } catch (error) {
      console.error("❌ [Get Agent Stats] Failed", {
        requestId,
        userId: user.id,
        locationId: input.locationId,
        duration: `${Date.now() - startTime}ms`,
        error: error instanceof Error ? error.message : String(error),
      });
      throw error;
    }
  },
);

// =============================================================================
// PART 2: Advanced Analytics (Sentiment, Trends, Anomalies)
// These call PostgreSQL functions defined in scripts/db-advanced.sql
// =============================================================================

// Additional schemas
const sentimentSummarySchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(1).max(365).default(30),
});

const sentimentTimelineSchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(1).max(365).default(30),
  granularity: z.enum(["day", "week", "month"]).default("day"),
});

const topIssuesSchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(1).max(365).default(30),
  maxIssues: z.number().int().min(1).max(50).default(10),
});

const ratingTrendSchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(7).max(365).default(90),
  windowSize: z.number().int().min(3).max(30).default(7),
});

const anomalyDetectionSchema = z.object({
  locationId: z.string().uuid(),
  sensitivity: z.number().min(1).max(4).default(2),
});

const negativeClustersSchema = z.object({
  locationId: z.string().uuid(),
  windowHours: z.number().int().min(6).max(168).default(48),
  threshold: z.number().int().min(2).max(10).default(3),
});

// Additional Types
export interface SentimentSummary {
  totalReviews: number;
  positiveCount: number;
  neutralCount: number;
  negativeCount: number;
  avgSentiment: number | null;
  sentimentTrend: number | null;
}

export interface SentimentTimelinePoint {
  periodStart: Date;
  avgSentiment: number;
  reviewCount: number;
  positiveRatio: number;
}

export interface TopIssue {
  issueCategory: string;
  occurrenceCount: number;
  avgStarRating: number;
  sampleReviewId: string;
}

export interface RatingTrendPoint {
  periodDate: Date;
  dailyRating: number;
  movingAvg: number;
  reviewCount: number;
  trendDirection: "up" | "down" | "stable";
}

export interface WeeklyComparisonMetric {
  metricName: string;
  thisWeek: number | null;
  lastWeek: number | null;
  changePercent: number | null;
  changeDirection: "up" | "down" | "stable";
}

export interface RatingAnomaly {
  anomalyDate: Date;
  dailyRating: number;
  expectedRating: number;
  deviation: number;
  anomalyType: "rating_drop" | "rating_spike";
  severity: "critical" | "warning" | "info";
}

export interface VolumeAnomaly {
  anomalyDate: Date;
  reviewCount: number;
  expectedCount: number;
  deviationPercent: number;
  anomalyType: "review_surge" | "review_drop";
  severity: "critical" | "warning" | "info";
}

export interface NegativeCluster {
  clusterStart: Date;
  clusterEnd: Date;
  negativeCount: number;
  avgSentiment: number;
  reviewIds: string[];
}

// =============================================================================
// Sentiment Tracking Actions
// =============================================================================

// Helper type for raw SQL query results
type RawSQLResult = { rows: Record<string, unknown>[] };

/**
 * Get sentiment summary for a location
 */
export const getSentimentSummaryAction = createSafeAction(
  sentimentSummarySchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_sentiment_summary(
          ${input.locationId}::uuid,
          ${input.daysBack}
        )
      `)) as unknown as RawSQLResult;

      if (!result.rows || result.rows.length === 0) {
        return {
          totalReviews: 0,
          positiveCount: 0,
          neutralCount: 0,
          negativeCount: 0,
          avgSentiment: null,
          sentimentTrend: null,
        } as SentimentSummary;
      }

      const row = result.rows[0];
      return {
        totalReviews: Number(row.total_reviews) || 0,
        positiveCount: Number(row.positive_count) || 0,
        neutralCount: Number(row.neutral_count) || 0,
        negativeCount: Number(row.negative_count) || 0,
        avgSentiment:
          row.avg_sentiment !== null ? Number(row.avg_sentiment) : null,
        sentimentTrend:
          row.sentiment_trend !== null ? Number(row.sentiment_trend) : null,
      } as SentimentSummary;
    } catch (error) {
      console.error("Error getting sentiment summary:", error);
      throw new Error("فشل في جلب ملخص المشاعر");
    }
  },
);

/**
 * Get sentiment timeline for charts
 */
export const getSentimentTimelineAction = createSafeAction(
  sentimentTimelineSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_sentiment_timeline(
          ${input.locationId}::uuid,
          ${input.daysBack},
          ${input.granularity}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          periodStart: new Date(r.period_start as string),
          avgSentiment: Number(r.avg_sentiment) || 0,
          reviewCount: Number(r.review_count) || 0,
          positiveRatio: Number(r.positive_ratio) || 0,
        };
      }) as SentimentTimelinePoint[];
    } catch (error) {
      console.error("Error getting sentiment timeline:", error);
      throw new Error("فشل في جلب الجدول الزمني للمشاعر");
    }
  },
);

/**
 * Get top issues from negative reviews
 */
export const getTopIssuesAction = createSafeAction(
  topIssuesSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_top_issues(
          ${input.locationId}::uuid,
          ${input.daysBack},
          ${input.maxIssues}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          issueCategory: String(r.issue_category),
          occurrenceCount: Number(r.occurrence_count) || 0,
          avgStarRating: Number(r.avg_star_rating) || 0,
          sampleReviewId: String(r.sample_review_id),
        };
      }) as TopIssue[];
    } catch (error) {
      console.error("Error getting top issues:", error);
      throw new Error("فشل في جلب أهم المشاكل");
    }
  },
);

// =============================================================================
// Trend Analysis Actions
// =============================================================================

/**
 * Get rating trend with moving average
 */
export const getRatingTrendAction = createSafeAction(
  ratingTrendSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_rating_trend(
          ${input.locationId}::uuid,
          ${input.daysBack},
          ${input.windowSize}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          periodDate: new Date(r.period_date as string),
          dailyRating: Number(r.daily_rating) || 0,
          movingAvg: Number(r.moving_avg) || 0,
          reviewCount: Number(r.review_count) || 0,
          trendDirection:
            (r.trend_direction as "up" | "down" | "stable") || "stable",
        };
      }) as RatingTrendPoint[];
    } catch (error) {
      console.error("Error getting rating trend:", error);
      throw new Error("فشل في جلب اتجاه التقييمات");
    }
  },
);

/**
 * Get weekly comparison metrics
 */
export const getWeeklyComparisonAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_weekly_comparison(${input.locationId}::uuid)
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          metricName: String(r.metric_name),
          thisWeek: r.this_week !== null ? Number(r.this_week) : null,
          lastWeek: r.last_week !== null ? Number(r.last_week) : null,
          changePercent:
            r.change_percent !== null ? Number(r.change_percent) : null,
          changeDirection:
            (r.change_direction as "up" | "down" | "stable") || "stable",
        };
      }) as WeeklyComparisonMetric[];
    } catch (error) {
      console.error("Error getting weekly comparison:", error);
      throw new Error("فشل في جلب مقارنة الأسبوع");
    }
  },
);

// =============================================================================
// Anomaly Detection Actions
// =============================================================================

/**
 * Detect rating anomalies
 */
export const detectRatingAnomaliesAction = createSafeAction(
  anomalyDetectionSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM detect_rating_anomalies(
          ${input.locationId}::uuid,
          ${input.sensitivity}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          anomalyDate: new Date(r.anomaly_date as string),
          dailyRating: Number(r.daily_rating) || 0,
          expectedRating: Number(r.expected_rating) || 0,
          deviation: Number(r.deviation) || 0,
          anomalyType:
            (r.anomaly_type as "rating_drop" | "rating_spike") || "rating_drop",
          severity: (r.severity as "critical" | "warning" | "info") || "info",
        };
      }) as RatingAnomaly[];
    } catch (error) {
      console.error("Error detecting rating anomalies:", error);
      throw new Error("فشل في اكتشاف الشذوذ في التقييمات");
    }
  },
);

/**
 * Detect review volume anomalies
 */
export const detectVolumeAnomaliesAction = createSafeAction(
  anomalyDetectionSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM detect_volume_anomalies(
          ${input.locationId}::uuid,
          ${input.sensitivity}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          anomalyDate: new Date(r.anomaly_date as string),
          reviewCount: Number(r.review_count) || 0,
          expectedCount: Number(r.expected_count) || 0,
          deviationPercent: Number(r.deviation_percent) || 0,
          anomalyType:
            (r.anomaly_type as "review_surge" | "review_drop") ||
            "review_surge",
          severity: (r.severity as "critical" | "warning" | "info") || "info",
        };
      }) as VolumeAnomaly[];
    } catch (error) {
      console.error("Error detecting volume anomalies:", error);
      throw new Error("فشل في اكتشاف الشذوذ في حجم المراجعات");
    }
  },
);

/**
 * Detect negative sentiment clusters
 */
export const detectNegativeClustersAction = createSafeAction(
  negativeClustersSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM detect_negative_clusters(
          ${input.locationId}::uuid,
          ${input.windowHours},
          ${input.threshold}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          clusterStart: new Date(r.cluster_start as string),
          clusterEnd: new Date(r.cluster_end as string),
          negativeCount: Number(r.negative_count) || 0,
          avgSentiment: Number(r.avg_sentiment) || 0,
          reviewIds: (r.review_ids as string[]) || [],
        };
      }) as NegativeCluster[];
    } catch (error) {
      console.error("Error detecting negative clusters:", error);
      throw new Error("فشل في اكتشاف تجمعات المراجعات السلبية");
    }
  },
);

// =============================================================================
// Combined Location Analytics
// =============================================================================

export interface LocationInsights {
  sentimentSummary: SentimentSummary;
  weeklyComparison: WeeklyComparisonMetric[];
  topIssues: TopIssue[];
  ratingAnomalies: RatingAnomaly[];
  volumeAnomalies: VolumeAnomaly[];
  negativeClusters: NegativeCluster[];
}

/**
 * Get comprehensive analytics insights for a location
 */
export const getLocationInsightsAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db, user } = ctx;

    try {
      // Verify ownership
      const userAccounts = await db
        .select({ id: googleAccounts.id })
        .from(googleAccounts)
        .where(eq(googleAccounts.profileId, user.id));

      const accountIds = userAccounts.map((a) => a.id);

      const locationResult = await db
        .select({ id: locations.id })
        .from(locations)
        .where(
          and(
            eq(locations.id, input.locationId),
            accountIds.length > 0
              ? inArray(locations.accountId, accountIds)
              : eq(locations.id, ""),
          ),
        )
        .limit(1);

      if (locationResult.length === 0) {
        throw new Error("Location not found or access denied");
      }

      // Run all queries in parallel
      const [
        sentimentResult,
        weeklyResult,
        issuesResult,
        ratingAnomaliesResult,
        volumeAnomaliesResult,
        clustersResult,
      ] = (await Promise.all([
        db.execute(
          sql`SELECT * FROM get_sentiment_summary(${input.locationId}::uuid, 30)`,
        ),
        db.execute(
          sql`SELECT * FROM get_weekly_comparison(${input.locationId}::uuid)`,
        ),
        db.execute(
          sql`SELECT * FROM get_top_issues(${input.locationId}::uuid, 30, 5)`,
        ),
        db.execute(
          sql`SELECT * FROM detect_rating_anomalies(${input.locationId}::uuid, 2)`,
        ),
        db.execute(
          sql`SELECT * FROM detect_volume_anomalies(${input.locationId}::uuid, 2)`,
        ),
        db.execute(
          sql`SELECT * FROM detect_negative_clusters(${input.locationId}::uuid, 48, 3)`,
        ),
      ])) as unknown as RawSQLResult[];

      // Parse sentiment summary
      const sentimentRow = sentimentResult.rows?.[0] as
        | Record<string, unknown>
        | undefined;
      const sentimentSummary: SentimentSummary = sentimentRow
        ? {
            totalReviews: Number(sentimentRow.total_reviews) || 0,
            positiveCount: Number(sentimentRow.positive_count) || 0,
            neutralCount: Number(sentimentRow.neutral_count) || 0,
            negativeCount: Number(sentimentRow.negative_count) || 0,
            avgSentiment:
              sentimentRow.avg_sentiment !== null
                ? Number(sentimentRow.avg_sentiment)
                : null,
            sentimentTrend:
              sentimentRow.sentiment_trend !== null
                ? Number(sentimentRow.sentiment_trend)
                : null,
          }
        : {
            totalReviews: 0,
            positiveCount: 0,
            neutralCount: 0,
            negativeCount: 0,
            avgSentiment: null,
            sentimentTrend: null,
          };

      return {
        sentimentSummary,
        weeklyComparison: (weeklyResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            metricName: String(row.metric_name),
            thisWeek: row.this_week !== null ? Number(row.this_week) : null,
            lastWeek: row.last_week !== null ? Number(row.last_week) : null,
            changePercent:
              row.change_percent !== null ? Number(row.change_percent) : null,
            changeDirection:
              (row.change_direction as "up" | "down" | "stable") || "stable",
          };
        }) as WeeklyComparisonMetric[],
        topIssues: (issuesResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            issueCategory: String(row.issue_category),
            occurrenceCount: Number(row.occurrence_count) || 0,
            avgStarRating: Number(row.avg_star_rating) || 0,
            sampleReviewId: String(row.sample_review_id),
          };
        }) as TopIssue[],
        ratingAnomalies: (ratingAnomaliesResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            anomalyDate: new Date(row.anomaly_date as string),
            dailyRating: Number(row.daily_rating) || 0,
            expectedRating: Number(row.expected_rating) || 0,
            deviation: Number(row.deviation) || 0,
            anomalyType:
              (row.anomaly_type as "rating_drop" | "rating_spike") ||
              "rating_drop",
            severity:
              (row.severity as "critical" | "warning" | "info") || "info",
          };
        }) as RatingAnomaly[],
        volumeAnomalies: (volumeAnomaliesResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            anomalyDate: new Date(row.anomaly_date as string),
            reviewCount: Number(row.review_count) || 0,
            expectedCount: Number(row.expected_count) || 0,
            deviationPercent: Number(row.deviation_percent) || 0,
            anomalyType:
              (row.anomaly_type as "review_surge" | "review_drop") ||
              "review_surge",
            severity:
              (row.severity as "critical" | "warning" | "info") || "info",
          };
        }) as VolumeAnomaly[],
        negativeClusters: (clustersResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            clusterStart: new Date(row.cluster_start as string),
            clusterEnd: new Date(row.cluster_end as string),
            negativeCount: Number(row.negative_count) || 0,
            avgSentiment: Number(row.avg_sentiment) || 0,
            reviewIds: (row.review_ids as string[]) || [],
          };
        }) as NegativeCluster[],
      } as LocationInsights;
    } catch (error) {
      console.error("Error getting location insights:", error);
      throw new Error("فشل في جلب تحليلات الموقع");
    }
  },
);

// =============================================================================
// PART 3: Memory & Recommendations Actions
// =============================================================================

import {
  getRecommendations,
  getContentSuggestions,
  getRecentConversations,
  storeConversationSummary,
  type Recommendation,
} from "@/lib/ai/memory";

// Types
export interface MemoryStats {
  memoryType: string;
  totalMemories: number;
  avgConfidence: number;
  avgUsageCount: number;
  mostRecent: Date | null;
}

export interface LearnedPatternStats {
  patternType: string;
  totalPatterns: number;
  avgSuccessCount: number;
  mostUsedTools: string[];
  lastLearnedAt: Date | null;
}

export interface CategoryDistribution {
  category: string;
  reviewCount: number;
  avgStarRating: number;
  avgSentiment: number;
  trend: "increasing" | "decreasing" | "stable";
}

export interface RatingFactor {
  factorName: string;
  factorValue: number;
  impactDirection: string;
  significance: string;
}

// Schemas
const recommendationsSchema = z.object({
  locationId: z.string().uuid(),
  context: z
    .object({
      currentTask: z.string().optional(),
      reviewType: z.enum(["positive", "negative", "neutral"]).optional(),
    })
    .optional(),
});

const conversationSummarySchema = z.object({
  locationId: z.string().uuid(),
  chatId: z.string().uuid(),
  mainTopics: z.array(z.string()),
  decisions: z.array(z.string()),
  pendingActions: z.array(z.string()),
  keyFacts: z.array(z.string()),
});

const categoryDistributionSchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(1).max(365).default(30),
});

/**
 * Get smart recommendations for a location
 */
export const getRecommendationsAction = createSafeAction(
  recommendationsSchema,
  async (input, ctx) => {
    const { user } = ctx;

    try {
      // Verify ownership (simplified - full check done in memory functions)
      const recommendations = await getRecommendations(
        input.locationId,
        input.context,
      );

      return recommendations as Recommendation[];
    } catch (error) {
      console.error("Error getting recommendations:", error);
      throw new Error("فشل في جلب التوصيات");
    }
  },
);

/**
 * Get content suggestions for posts
 */
export const getContentSuggestionsAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    contentType: z.enum(["post", "offer", "event", "update"]).optional(),
  }),
  async (input) => {
    try {
      const suggestions = await getContentSuggestions(
        input.locationId,
        input.contentType,
      );
      return suggestions;
    } catch (error) {
      console.error("Error getting content suggestions:", error);
      throw new Error("فشل في جلب اقتراحات المحتوى");
    }
  },
);

/**
 * Get recent conversation summaries
 */
export const getRecentConversationsAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    limit: z.number().int().min(1).max(20).default(5),
  }),
  async (input) => {
    try {
      const conversations = await getRecentConversations(
        input.locationId,
        input.limit,
      );

      return conversations.map((c) => ({
        id: c.id,
        key: c.key,
        value: c.value,
        createdAt: c.createdAt,
        lastUsedAt: c.lastUsedAt,
      }));
    } catch (error) {
      console.error("Error getting recent conversations:", error);
      throw new Error("فشل في جلب المحادثات السابقة");
    }
  },
);

/**
 * Store conversation summary for future context
 */
export const storeConversationSummaryAction = createSafeAction(
  conversationSummarySchema,
  async (input) => {
    try {
      const memory = await storeConversationSummary(
        input.locationId,
        input.chatId,
        {
          mainTopics: input.mainTopics,
          decisions: input.decisions,
          pendingActions: input.pendingActions,
          keyFacts: input.keyFacts,
        },
      );

      return {
        id: memory.id,
        stored: true,
      };
    } catch (error) {
      console.error("Error storing conversation summary:", error);
      throw new Error("فشل في حفظ ملخص المحادثة");
    }
  },
);

/**
 * Get memory stats for a location
 */
export const getMemoryStatsAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_memory_stats(${input.locationId}::uuid)
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          memoryType: String(r.memory_type),
          totalMemories: Number(r.total_memories) || 0,
          avgConfidence: Number(r.avg_confidence) || 0,
          avgUsageCount: Number(r.avg_usage_count) || 0,
          mostRecent: r.most_recent ? new Date(r.most_recent as string) : null,
        };
      }) as MemoryStats[];
    } catch (error) {
      console.error("Error getting memory stats:", error);
      throw new Error("فشل في جلب إحصائيات الذاكرة");
    }
  },
);

/**
 * Get learned patterns stats
 */
export const getLearnedPatternsStatsAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_learned_patterns_stats(${input.locationId}::uuid)
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          patternType: String(r.pattern_type),
          totalPatterns: Number(r.total_patterns) || 0,
          avgSuccessCount: Number(r.avg_success_count) || 0,
          mostUsedTools: (r.most_used_tools as string[]) || [],
          lastLearnedAt: r.last_learned_at
            ? new Date(r.last_learned_at as string)
            : null,
        };
      }) as LearnedPatternStats[];
    } catch (error) {
      console.error("Error getting learned patterns stats:", error);
      throw new Error("فشل في جلب إحصائيات الأنماط المتعلمة");
    }
  },
);

/**
 * Get category distribution for auto-categorization insights
 */
export const getCategoryDistributionAction = createSafeAction(
  categoryDistributionSchema,
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_category_distribution(
          ${input.locationId}::uuid,
          ${input.daysBack}
        )
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          category: String(r.category),
          reviewCount: Number(r.review_count) || 0,
          avgStarRating: Number(r.avg_star_rating) || 0,
          avgSentiment: Number(r.avg_sentiment) || 0,
          trend:
            (r.trend as "increasing" | "decreasing" | "stable") || "stable",
        };
      }) as CategoryDistribution[];
    } catch (error) {
      console.error("Error getting category distribution:", error);
      throw new Error("فشل في جلب توزيع التصنيفات");
    }
  },
);

/**
 * Get rating factors for prediction
 */
export const getRatingFactorsAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db } = ctx;

    try {
      const result = (await db.execute(sql`
        SELECT * FROM get_rating_factors(${input.locationId}::uuid)
      `)) as unknown as RawSQLResult;

      return (result.rows || []).map((row) => {
        const r = row as Record<string, unknown>;
        return {
          factorName: String(r.factor_name),
          factorValue: Number(r.factor_value) || 0,
          impactDirection: String(r.impact_direction),
          significance: String(r.significance),
        };
      }) as RatingFactor[];
    } catch (error) {
      console.error("Error getting rating factors:", error);
      throw new Error("فشل في جلب عوامل التقييم");
    }
  },
);

// =============================================================================
// Combined Intelligence Dashboard Action
// =============================================================================

export interface IntelligenceDashboard {
  recommendations: Recommendation[];
  memoryStats: MemoryStats[];
  learnedPatterns: LearnedPatternStats[];
  categoryDistribution: CategoryDistribution[];
  ratingFactors: RatingFactor[];
}

/**
 * Get comprehensive intelligence dashboard data
 */
export const getIntelligenceDashboardAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input, ctx) => {
    const { db } = ctx;

    try {
      // Run all queries in parallel
      const [
        recommendations,
        memoryStatsResultRaw,
        patternsResultRaw,
        categoryResultRaw,
        factorsResultRaw,
      ] = await Promise.all([
        getRecommendations(input.locationId),
        db.execute(
          sql`SELECT * FROM get_memory_stats(${input.locationId}::uuid)`,
        ),
        db.execute(
          sql`SELECT * FROM get_learned_patterns_stats(${input.locationId}::uuid)`,
        ),
        db.execute(
          sql`SELECT * FROM get_category_distribution(${input.locationId}::uuid, 30)`,
        ),
        db.execute(
          sql`SELECT * FROM get_rating_factors(${input.locationId}::uuid)`,
        ),
      ]);

      // Type assertions for raw SQL results
      const memoryStatsResult = memoryStatsResultRaw as unknown as RawSQLResult;
      const patternsResult = patternsResultRaw as unknown as RawSQLResult;
      const categoryResult = categoryResultRaw as unknown as RawSQLResult;
      const factorsResult = factorsResultRaw as unknown as RawSQLResult;

      return {
        recommendations,
        memoryStats: (memoryStatsResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            memoryType: String(row.memory_type),
            totalMemories: Number(row.total_memories) || 0,
            avgConfidence: Number(row.avg_confidence) || 0,
            avgUsageCount: Number(row.avg_usage_count) || 0,
            mostRecent: row.most_recent
              ? new Date(row.most_recent as string)
              : null,
          };
        }),
        learnedPatterns: (patternsResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            patternType: String(row.pattern_type),
            totalPatterns: Number(row.total_patterns) || 0,
            avgSuccessCount: Number(row.avg_success_count) || 0,
            mostUsedTools: (row.most_used_tools as string[]) || [],
            lastLearnedAt: row.last_learned_at
              ? new Date(row.last_learned_at as string)
              : null,
          };
        }),
        categoryDistribution: (categoryResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            category: String(row.category),
            reviewCount: Number(row.review_count) || 0,
            avgStarRating: Number(row.avg_star_rating) || 0,
            avgSentiment: Number(row.avg_sentiment) || 0,
            trend:
              (row.trend as "increasing" | "decreasing" | "stable") || "stable",
          };
        }),
        ratingFactors: (factorsResult.rows || []).map((r) => {
          const row = r as Record<string, unknown>;
          return {
            factorName: String(row.factor_name),
            factorValue: Number(row.factor_value) || 0,
            impactDirection: String(row.impact_direction),
            significance: String(row.significance),
          };
        }),
      } as IntelligenceDashboard;
    } catch (error) {
      console.error("Error getting intelligence dashboard:", error);
      throw new Error("فشل في جلب لوحة الذكاء");
    }
  },
);

// =============================================================================
// PART 4: Phase 6 - Multi-modal & Competitive Analysis Actions
// =============================================================================

import {
  generateSWOTAnalysis,
  generateBenchmarkScorecard,
  generateCompetitiveReport,
  estimateMarketShare,
  type SWOTAnalysis,
  type BenchmarkScorecard,
} from "@/lib/ai/competitive";

import {
  analyzeImageForSearch,
  generateMultimodalEmbedding,
  compareImages,
} from "@/lib/ai/embeddings";

// Types for Phase 6
export interface ImageAnalysisResult {
  description: string;
  objects: string[];
  text: string[];
  sentiment: "positive" | "neutral" | "negative";
  businessRelevance: number;
}

export interface CompetitiveReportSummary {
  summary: string;
  swotScore: number;
  ratingPercentile: number;
  marketShare: number;
  topStrengths: string[];
  topThreats: string[];
  priorityActions: string[];
}

/**
 * Analyze an image for search indexing
 */
export const analyzeImageAction = createSafeAction(
  z.object({ imageUrl: z.string().url() }),
  async (input) => {
    try {
      const analysis = await analyzeImageForSearch(input.imageUrl);
      return analysis as ImageAnalysisResult;
    } catch (error) {
      console.error("Error analyzing image:", error);
      throw new Error("فشل في تحليل الصورة");
    }
  },
);

/**
 * Generate multimodal embedding for an image
 */
export const generateImageEmbeddingAction = createSafeAction(
  z.object({
    imageUrl: z.string().url(),
    contextText: z.string().optional(),
  }),
  async (input) => {
    try {
      const result = await generateMultimodalEmbedding(
        input.imageUrl,
        input.contextText,
      );
      return {
        analysis: result.analysis,
        embeddingGenerated: result.embedding.length === 768,
      };
    } catch (error) {
      console.error("Error generating image embedding:", error);
      throw new Error("فشل في إنشاء embedding للصورة");
    }
  },
);

/**
 * Compare two images for similarity
 */
export const compareImagesAction = createSafeAction(
  z.object({
    imageUrl1: z.string().url(),
    imageUrl2: z.string().url(),
  }),
  async (input) => {
    try {
      const result = await compareImages(input.imageUrl1, input.imageUrl2);
      return result;
    } catch (error) {
      console.error("Error comparing images:", error);
      throw new Error("فشل في مقارنة الصور");
    }
  },
);

/**
 * Generate SWOT analysis for a location
 */
export const getSWOTAnalysisAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input) => {
    try {
      const swot = await generateSWOTAnalysis(input.locationId);
      return swot as SWOTAnalysis;
    } catch (error) {
      console.error("Error generating SWOT analysis:", error);
      throw new Error("فشل في إنشاء تحليل SWOT");
    }
  },
);

/**
 * Get competitive benchmark scorecard
 */
export const getBenchmarkScorecardAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input) => {
    try {
      const scorecard = await generateBenchmarkScorecard(input.locationId);
      return scorecard as BenchmarkScorecard;
    } catch (error) {
      console.error("Error generating benchmark scorecard:", error);
      throw new Error("فشل في إنشاء بطاقة المقارنة");
    }
  },
);

/**
 * Estimate market share based on review volume
 */
export const getMarketShareAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input) => {
    try {
      const share = await estimateMarketShare(input.locationId);
      return share;
    } catch (error) {
      console.error("Error estimating market share:", error);
      throw new Error("فشل في تقدير الحصة السوقية");
    }
  },
);

/**
 * Get full competitive intelligence report
 */
export const getCompetitiveReportAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input) => {
    try {
      const report = await generateCompetitiveReport(input.locationId);

      // Return summarized version for the action
      return {
        summary: report.summary,
        swotScore: report.swot.overallScore,
        ratingPercentile: report.scorecard.benchmarks.rating.percentile,
        marketShare: 0, // Would need separate calculation
        topStrengths: report.swot.strengths.slice(0, 3).map((s) => s.item),
        topThreats: report.swot.threats.slice(0, 3).map((t) => t.item),
        priorityActions: report.actionPlan.slice(0, 3).map((a) => a.action),
        fullReport: report,
      };
    } catch (error) {
      console.error("Error generating competitive report:", error);
      throw new Error("فشل في إنشاء التقرير التنافسي");
    }
  },
);

/**
 * Combined Phase 6 Dashboard Action
 */
export interface Phase6Dashboard {
  multimodal: {
    imagesAnalyzed: number;
    searchableImages: number;
  };
  competitive: {
    swotScore: number;
    ratingPercentile: number;
    marketShareEstimate: number;
    topOpportunities: string[];
    topThreats: string[];
  };
  recommendations: string[];
}

export const getPhase6DashboardAction = createSafeAction(
  z.object({ locationId: z.string().uuid() }),
  async (input) => {
    try {
      // Run competitive analysis
      const [swot, scorecard, marketShare] = await Promise.all([
        generateSWOTAnalysis(input.locationId),
        generateBenchmarkScorecard(input.locationId),
        estimateMarketShare(input.locationId),
      ]);

      return {
        multimodal: {
          imagesAnalyzed: 0, // Would need to track in DB
          searchableImages: 0,
        },
        competitive: {
          swotScore: swot.overallScore,
          ratingPercentile: scorecard.benchmarks.rating.percentile,
          marketShareEstimate: Math.round(marketShare.yourShare * 10) / 10,
          topOpportunities: swot.opportunities.slice(0, 3).map((o) => o.item),
          topThreats: swot.threats.slice(0, 3).map((t) => t.item),
        },
        recommendations: scorecard.recommendations.map((r) => r.action),
      } as Phase6Dashboard;
    } catch (error) {
      console.error("Error getting Phase 6 dashboard:", error);
      throw new Error("فشل في جلب لوحة المرحلة 6");
    }
  },
);
