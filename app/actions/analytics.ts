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
