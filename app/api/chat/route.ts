// app/api/chat/route.ts
import { streamText, tool, type LanguageModel, stepCountIs } from "ai";
import type { ModelMessage } from "@ai-sdk/provider-utils";
import { db } from "@/lib/db";
import {
  chats,
  messages,
  locations,
  agentInteractions,
  businessDna,
  dnaPerformanceMetrics,
  learnedPatterns,
  type Chat,
} from "@/lib/db/schema";
import { randomUUID } from "crypto";
import { agentTools } from "@/lib/ai/tools";
import { GRACEFUL_FALLBACK_RESPONSES } from "@/lib/ai/adapter";
import {
  AI_CONFIG,
  CLAUDE_MODEL_ID,
  GEMINI_MODEL_ID,
  anthropic,
  google,
  hasAnthropicKey,
  hasGoogleKey,
} from "@/lib/ai/config";
import { generateEmbedding } from "@/lib/ai/embeddings";
import {
  buildModelMessagesForChatRequest,
  extractIncomingMessageText,
} from "@/lib/chat/chat-request-messages";
import { generateChatTitle, shouldAutotitleChat } from "@/lib/chat/chat-titles";
import { authorizeToolInput } from "@/lib/ai/tools/access";
import { buildPersistedToolInvocations } from "@/lib/chat/persisted-tool-invocations";
// NEW: Modular prompts system
import {
  buildSystemPrompt,
  getSpecialistModeFromTab,
  type LocationContext,
  type AgentMode,
} from "@/lib/ai/prompts/index";
// NEW: Memory context builder for AI personalization
import {
  buildMemoryContextSection,
  type ProfileScoreContext,
} from "@/lib/ai/prompts/context-builder";
// NEW: Profile score calculator for AI awareness
import { calculateProfileScore } from "@/lib/profile/score-calculator";
// NEW: Semantic Router for intent-based agent routing
import {
  smartRoute,
  initializeIntentEmbeddings,
  formatSharedContextForPrompt,
  type AgentType,
  type ChatMessage,
} from "@/lib/ai/semantic-router";
import { eq, and, desc, sql, isNotNull } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { applyRateLimit } from "@/lib/rate-limit";
import {
  assertQuota,
  FeatureNotAvailableError,
  QuotaExceededError,
} from "@/lib/billing-gate";
import { trackAIUsage } from "@/lib/ai/track-usage";
import { logError } from "@/lib/logger";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

// ==================== PROVIDER CONFIGURATION ====================

interface ProviderConfig {
  name: string;
  modelId: string;
  model: LanguageModel;
  available: boolean;
}

const hasValue = (value: string | null | undefined): value is string =>
  typeof value === "string" && value.trim().length > 0;

const isDefined = <T>(value: T | null | undefined): value is T =>
  value !== null && value !== undefined;

const toNullableString = (value: string | null | undefined): string | null =>
  hasValue(value) ? value : null;

function getAvailableProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = [];

  // 1. Anthropic Claude (Primary)
  if (hasAnthropicKey()) {
    providers.push({
      name: "claude",
      modelId: CLAUDE_MODEL_ID,
      model: anthropic(CLAUDE_MODEL_ID),
      available: true,
    });
  }

  // 2. Google Gemini (Fallback)
  if (hasGoogleKey()) {
    providers.push({
      name: "gemini",
      modelId: GEMINI_MODEL_ID,
      model: google(GEMINI_MODEL_ID),
      available: true,
    });
  }

  return providers;
}

// ==================== TYPE DEFINITIONS ====================

interface ContentMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface MessagePart {
  type: "text" | "image" | "file" | "tool-invocation" | "tool-result";
  text?: string;
  [key: string]: unknown;
}

interface PartsMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  parts: MessagePart[];
}

type IncomingMessage = ContentMessage | PartsMessage;

interface PageContext {
  pageType: "reviews" | "rankings" | "locations" | "posts" | "general";
  data?: unknown;
  suggestedActions: string[];
}

interface ChatRequestBody {
  messages: IncomingMessage[];
  locationId?: string;
  chatId?: string;
  activeTab?: string;
  pageContext?: PageContext;
}

// ==================== HELPER FUNCTIONS ====================

function extractTextContent(message: IncomingMessage): string {
  return extractIncomingMessageText(message);
}

function isUuid(value: string | undefined): value is string {
  if (!hasValue(value)) return false;
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    value,
  );
}

async function getOrCreateChat(
  userId: string,
  chatId?: string,
  locationId?: string,
  firstMessage?: string,
): Promise<Chat> {
  if (hasValue(chatId)) {
    const existingChat = await db
      .select({
        id: chats.id,
        userId: chats.userId,
        locationId: chats.locationId,
        title: chats.title,
        metadata: chats.metadata,
        createdAt: chats.createdAt,
        updatedAt: chats.updatedAt,
      })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    if (existingChat.length > 0) {
      const chat = existingChat[0];

      if (
        hasValue(locationId) &&
        chat.locationId !== null &&
        chat.locationId !== locationId
      ) {
        throw new Error("CHAT_LOCATION_MISMATCH");
      }

      return chat;
    }
  }

  const title = hasValue(firstMessage)
    ? generateChatTitle(firstMessage)
    : "New Chat";
  const [newChat] = await db
    .insert(chats)
    .values({
      userId,
      locationId: hasValue(locationId) ? locationId : null,
      title,
    })
    .returning();

  return newChat;
}

/**
 * Prevents saving empty messages to DB
 */
async function saveMessage(
  chatId: string,
  role: "user" | "assistant" | "system",
  content: string,
  toolCalls?: unknown,
): Promise<void> {
  // Don't save empty noise unless it's a tool call
  if (content.trim().length === 0 && !isDefined(toolCalls)) return;

  await db.insert(messages).values({
    chatId,
    role,
    content,
    toolCalls: isDefined(toolCalls)
      ? (toolCalls as Record<string, unknown>)
      : null,
  });
}

/**
 * Filters out empty history messages to prevent Gemini 400 Errors
 */
async function loadChatHistory(
  chatId: string,
  limit: number = 50,
): Promise<ModelMessage[]> {
  const chatMessages = await db
    .select({ role: messages.role, content: messages.content })
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);

  return chatMessages
    .reverse()
    .map((msg) => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content ?? "",
    }))
    .filter((msg) => msg.content.trim() !== ""); // Remove empty history
}

// Type for location with relations
interface LocationWithRelations {
  locationName: string;
  primaryCategory: string | null;
  additionalCategories: Array<{
    displayName: string;
    categoryId: string;
  }> | null;
  description: string | null;
  phone: string | null;
  websiteUrl: string | null;
  address: {
    addressLines?: string[] | null;
    locality?: string | null;
    administrativeArea?: string | null;
    regionCode?: string | null;
  } | null;
  latitude: string | null;
  longitude: string | null;
  serviceArea: unknown | null;
  socialProfiles: Record<string, string | null> | null;
  metadata: {
    logoUrl?: string | null;
    coverUrl?: string | null;
    mapsUri?: string | null;
  } | null;
  account?: { profileId: string } | null;
  businessDna?: {
    voiceTone: "formal" | "casual" | "friendly" | "witty" | "empathetic";
    languageStyle: "modern" | "traditional" | "direct";
    useEmojis: boolean;
    signature: string | null;
    businessType: string;
    keyServices: string[];
    contactPhone: string | null;
    contactEmail: string | null;
    refundPolicy: string | null;
    bookingPolicy: string | null;
    neverMention: string[];
    allowDiscountOffers: boolean;
    knowledgeBase: string | null;
  } | null;
}

// Only the fields read below; skips hours, settings, sync state and the
// knowledge_base embedding/fts columns.
async function queryLocationWithRelations(
  locationId: string,
): Promise<LocationWithRelations | undefined> {
  return (await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    columns: {
      locationName: true,
      primaryCategory: true,
      additionalCategories: true,
      description: true,
      phone: true,
      websiteUrl: true,
      address: true,
      latitude: true,
      longitude: true,
      serviceArea: true,
      socialProfiles: true,
      metadata: true,
    },
    with: {
      account: { columns: { profileId: true } },
      businessDna: {
        // The knowledgeBase relation below overrides the knowledgeBase text
        // column on the same key, so the column is not selected.
        columns: {
          voiceTone: true,
          languageStyle: true,
          useEmojis: true,
          signature: true,
          businessType: true,
          keyServices: true,
          contactPhone: true,
          contactEmail: true,
          refundPolicy: true,
          bookingPolicy: true,
          neverMention: true,
          allowDiscountOffers: true,
        },
        with: {
          knowledgeBase: {
            columns: { question: true, answer: true, category: true },
            limit: 20,
          },
        },
      },
    },
  })) as LocationWithRelations | undefined;
}

function buildProfileScore(
  locationData: LocationWithRelations,
): ProfileScoreContext {
  const profileScoreResult = calculateProfileScore({
    locationName: locationData.locationName,
    primaryCategory: locationData.primaryCategory,
    additionalCategories: locationData.additionalCategories,
    phone: locationData.phone,
    websiteUrl: locationData.websiteUrl,
    description: locationData.description,
    address: locationData.address,
    latitude: locationData.latitude,
    longitude: locationData.longitude,
    serviceArea: locationData.serviceArea,
    socialProfiles: locationData.socialProfiles as Record<
      string,
      string | null
    > | null,
    metadata: locationData.metadata,
  });

  return {
    percentage: profileScoreResult.percentage,
    status: profileScoreResult.status,
    improvements: profileScoreResult.improvements.map((imp) => ({
      title: imp.title,
      description: imp.description,
      points: imp.points,
      priority: imp.priority,
      field: imp.field,
    })),
    stats: profileScoreResult.stats,
  };
}

interface KnowledgeBaseEntry {
  question: string;
  answer: string;
  category: string | null;
}

function buildDnaContext(
  dna: NonNullable<LocationWithRelations["businessDna"]>,
): LocationContext["dna"] {
  const faqEntries = dna.knowledgeBase as unknown as
    | KnowledgeBaseEntry[]
    | null;
  return {
    voiceTone: dna.voiceTone,
    languageStyle: dna.languageStyle,
    useEmojis: dna.useEmojis,
    signature: toNullableString(dna.signature),
    businessType: dna.businessType,
    keyServices: dna.keyServices,
    keywords: dna.keyServices,
    contactPhone: toNullableString(dna.contactPhone),
    contactEmail: toNullableString(dna.contactEmail),
    refundPolicy: toNullableString(dna.refundPolicy),
    bookingPolicy: toNullableString(dna.bookingPolicy),
    neverMention: dna.neverMention as string[],
    allowDiscountOffers: dna.allowDiscountOffers,
    knowledgeBase: toNullableString(dna.knowledgeBase),
    faq:
      faqEntries?.map((kb) => ({
        question: kb.question,
        answer: kb.answer,
        category: toNullableString(kb.category),
      })) ?? [],
  };
}

async function fetchLocationContext(
  locationId: string,
  userId: string,
): Promise<LocationContext | null> {
  const locationData = await queryLocationWithRelations(locationId);

  if (!isDefined(locationData) || locationData.account?.profileId !== userId)
    return null;

  return {
    id: locationId, // CRITICAL: Include location ID for tool calls
    name: locationData.locationName,
    category: toNullableString(locationData.primaryCategory),
    description: toNullableString(locationData.description),
    phone: toNullableString(locationData.phone),
    websiteUrl: toNullableString(locationData.websiteUrl),
    dna: isDefined(locationData.businessDna)
      ? buildDnaContext(locationData.businessDna)
      : null,
    profileScore: buildProfileScore(locationData),
  };
}

function shouldFallback(error: unknown): boolean {
  if (!(error instanceof Error)) return true;
  const message = error.message.toLowerCase();
  return [
    "rate limit",
    "quota",
    "capacity",
    "overloaded",
    "timeout",
    "503",
    "529",
    "too many requests",
    "resource exhausted",
  ].some((err) => message.includes(err));
}

/**
 * Safely formats an embedding array for pgvector operations
 * Validates that all elements are valid numbers to prevent injection risks
 */
function formatEmbeddingForPgvector(embedding: number[]): string {
  if (!Array.isArray(embedding)) {
    throw new Error("Invalid embedding: must be an array");
  }
  if (embedding.length === 0) {
    throw new Error("Invalid embedding: array cannot be empty");
  }
  // Validate all elements are finite numbers
  for (let i = 0; i < embedding.length; i++) {
    const val = embedding[i];
    if (typeof val !== "number" || !Number.isFinite(val)) {
      throw new Error(
        `Invalid embedding: element at index ${i} is not a valid number`,
      );
    }
  }
  return `[${embedding.join(",")}]`;
}

/**
 * Fetches similar learned patterns based on user question
 * Uses vector similarity to find patterns that worked before
 */
async function fetchLearnedPatterns(
  locationId: string,
  userQuestion: string,
  limit: number = 3,
): Promise<
  { pattern: string; answer: string; tools: string[]; successCount: number }[]
> {
  try {
    if (!hasValue(userQuestion) || userQuestion.length < 10) return [];

    // Generate embedding for user question
    const questionEmbedding = await generateEmbedding(userQuestion);
    // Security: Validate and format embedding to prevent any injection risks
    const embeddingVector = formatEmbeddingForPgvector(questionEmbedding);

    // Find similar patterns using cosine similarity
    const similarPatterns = await db
      .select({
        questionPattern: learnedPatterns.questionPattern,
        goodAnswer: learnedPatterns.goodAnswer,
        toolsUsed: learnedPatterns.toolsUsed,
        successCount: learnedPatterns.successCount,
        similarity: sql<number>`1 - (${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector)`,
      })
      .from(learnedPatterns)
      .where(
        and(
          eq(learnedPatterns.locationId, locationId),
          isNotNull(learnedPatterns.questionEmbedding),
          // Minimum similarity threshold of 0.65 for relevant patterns
          sql`1 - (${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector) > 0.65`,
        ),
      )
      .orderBy(
        sql`${learnedPatterns.questionEmbedding} <=> ${embeddingVector}::vector`,
      )
      .limit(limit);

    return similarPatterns.map((p) => ({
      pattern: p.questionPattern,
      answer: p.goodAnswer,
      tools: (p.toolsUsed as string[] | null | undefined) ?? [],
      successCount: p.successCount,
    }));
  } catch {
    return [];
  }
}

/**
 * Builds context from learned patterns to inject into system prompt
 */
function buildLearnedPatternsContext(
  patterns: {
    pattern: string;
    answer: string;
    tools: string[];
    successCount: number;
  }[],
): string {
  if (patterns.length === 0) return "";

  const patternsText = patterns
    .map((p, i) => {
      const toolsUsed =
        p.tools.length > 0 ? `Tools: ${p.tools.join(", ")}` : "";
      return `${i + 1}. Q: "${p.pattern.slice(0, 100)}${p.pattern.length > 100 ? "..." : ""}"
   → Used ${p.successCount} times successfully
   ${toolsUsed}
   → Answer approach: ${p.answer.slice(0, 150)}${p.answer.length > 150 ? "..." : ""}`;
    })
    .join("\n\n");

  return `

<learned_patterns>
**Similar questions that worked well before (use as guidance):**

${patternsText}

Note: These patterns have been successful with similar questions. Consider using similar approaches.
</learned_patterns>`;
}

interface InteractionTrackingContext {
  startTime: number;
  locationId?: string;
  messageCount: number;
  routedAgent?: AgentType;
  routeConfidence?: number;
}

type GuardableTool = {
  description: string;
  inputSchema: Parameters<typeof tool>[0]["inputSchema"];
  execute: (input: Record<string, unknown>) => Promise<unknown> | unknown;
};

function createScopedAgentTools(params: {
  userId: string;
  activeLocationId?: string;
}): typeof agentTools {
  return Object.fromEntries(
    Object.entries(agentTools).map(([toolName, definition]) => {
      const guardableTool = definition as unknown as GuardableTool;

      return [
        toolName,
        tool({
          description: guardableTool.description,
          inputSchema: guardableTool.inputSchema,
          execute: async (input: Record<string, unknown>) => {
            const authorizedInput = await authorizeToolInput({
              userId: params.userId,
              activeLocationId: params.activeLocationId,
              input,
            });

            return guardableTool.execute(authorizedInput);
          },
        }),
      ];
    }),
  ) as typeof agentTools;
}

async function generateResponseWithFallback(
  providers: ProviderConfig[],
  systemPrompt: string,
  messages: ModelMessage[],
  chatId: string,
  scopedTools: typeof agentTools,
  trackingContext?: InteractionTrackingContext,
  user?: { id: string },
): Promise<{ response: Response; providerName: string } | null> {
  const failedProviders: { name: string; error: string }[] = [];

  for (const provider of providers) {
    try {
      const systemWithCaching =
        provider.name === "claude"
          ? {
              role: "system" as const,
              content: systemPrompt,
              providerOptions: {
                anthropic: { cacheControl: { type: "ephemeral" } },
              },
            }
          : systemPrompt;

      // Ensure messages are valid before sending
      const validMessages = messages.filter((m) => {
        if (typeof m.content === "string") return m.content.trim() !== "";
        return Array.isArray(m.content) && m.content.length > 0;
      });

      const result = streamText({
        model: provider.model,
        system: systemWithCaching,
        messages: validMessages,
        maxOutputTokens: AI_CONFIG.maxOutputTokens.chat,
        ...(provider.name === "claude"
          ? { providerOptions: AI_CONFIG.providerOptions }
          : {}),
        tools: scopedTools,
        stopWhen: stepCountIs(5), // Allow up to 5 steps for tool calls + final response
        onFinish: async ({
          text,
          toolCalls,
          toolResults,
          usage,
          totalUsage,
          finishReason,
        }) => {
          try {
            const persistedToolInvocations = buildPersistedToolInvocations(
              toolCalls,
              toolResults,
            );

            await saveMessage(
              chatId,
              "assistant",
              text ?? "",
              persistedToolInvocations.length > 0
                ? { toolInvocations: persistedToolInvocations }
                : undefined,
            );
            await db
              .update(chats)
              .set({ updatedAt: new Date() })
              .where(eq(chats.id, chatId));

            // Track AI usage
            const finalUsage = totalUsage ?? usage;
            if (isDefined(finalUsage) && isDefined(user)) {
              const cachedTokens =
                finalUsage.inputTokenDetails?.cacheReadTokens ??
                (typeof (finalUsage as { cachedTokens?: number })
                  .cachedTokens === "number"
                  ? (finalUsage as { cachedTokens?: number }).cachedTokens
                  : undefined);

              await trackAIUsage({
                userId: user.id,
                locationId: trackingContext?.locationId,
                actionType: "chat",
                modelName: provider.modelId,
                tokensInput:
                  finalUsage.inputTokens ?? finalUsage.totalTokens ?? 0,
                tokensOutput: finalUsage.outputTokens ?? 0,
                cachedInputTokens: cachedTokens,
                metadata: {
                  chatId,
                  finishReason,
                  toolCallsCount: toolCalls?.length ?? 0,
                  provider: provider.name,
                  ...(cachedTokens !== undefined
                    ? { cachedInputTokens: cachedTokens }
                    : {}),
                },
              });
            }

            // Track interaction if we have location context
            if (hasValue(trackingContext?.locationId)) {
              const responseTime = Date.now() - trackingContext.startTime;
              // Extract tool calls - AI SDK uses 'input' not 'args'
              const extractedToolCalls =
                toolCalls?.map((tc) => ({
                  name: tc.toolName,
                  input: tc.input,
                })) ?? [];

              // Calculate engagement level based on message count
              const engagementLevel =
                trackingContext.messageCount <= 2
                  ? "low"
                  : trackingContext.messageCount <= 5
                    ? "medium"
                    : "high";

              await db.insert(agentInteractions).values({
                chatId,
                locationId: trackingContext.locationId,
                sessionId: randomUUID(),
                interactionType: "chat",
                responseTime,
                toolCallsUsed: extractedToolCalls,
                knowledgeBaseEntries: [], // Will be populated when KB search is used
                engagementLevel,
                approvalsRequested: 0,
                approvalsGranted: 0,
                approvalsRejected: 0,
              });

              // Record DNA performance metrics
              const dna = await db.query.businessDna.findFirst({
                where: eq(businessDna.locationId, trackingContext.locationId),
              });

              if (dna) {
                // Record response time metric
                await db.insert(dnaPerformanceMetrics).values({
                  dnaId: dna.id,
                  metricType: "response_time",
                  metricValue: responseTime,
                  period: "daily",
                  recordedAt: new Date(),
                });

                // Record engagement metric (1=low, 2=medium, 3=high)
                const engagementValue =
                  engagementLevel === "low"
                    ? 1
                    : engagementLevel === "medium"
                      ? 2
                      : 3;
                await db.insert(dnaPerformanceMetrics).values({
                  dnaId: dna.id,
                  metricType: "engagement",
                  metricValue: engagementValue,
                  period: "daily",
                  recordedAt: new Date(),
                });

                // Record tool usage metric
                if (extractedToolCalls.length > 0) {
                  await db.insert(dnaPerformanceMetrics).values({
                    dnaId: dna.id,
                    metricType: "tool_usage",
                    metricValue: extractedToolCalls.length,
                    period: "daily",
                    recordedAt: new Date(),
                  });
                }
              }
            }
          } catch {
            // Silent fail - saving message is not critical
          }
        },
      });

      const fullStreamIterator = result.fullStream[Symbol.asyncIterator]();
      const firstChunk = await fullStreamIterator.next();

      if (firstChunk.done === false && firstChunk.value.type === "error") {
        const errorChunk = firstChunk.value as {
          type: "error";
          error: unknown;
        };
        throw new Error(JSON.stringify(errorChunk.error));
      }

      const response = result.toUIMessageStreamResponse({
        headers: {
          "X-Chat-Id": chatId,
          "X-AI-Provider": provider.name,
          ...(isDefined(trackingContext?.routedAgent)
            ? { "X-Routed-Agent": trackingContext.routedAgent }
            : {}),
          ...(isDefined(trackingContext?.routeConfidence)
            ? {
                "X-Route-Confidence":
                  trackingContext.routeConfidence.toFixed(2),
              }
            : {}),
        },
      });

      return { response, providerName: provider.name };
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : String(error);
      failedProviders.push({ name: provider.name, error: errorMessage });
      if (shouldFallback(error)) continue;
      else break;
    }
  }

  return null;
}

function billingErrorResponse(error: unknown): NextResponse | null {
  if (error instanceof QuotaExceededError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        requiredPlan: error.requiredPlan,
        currentPlan: error.currentPlan,
        quota: error.quota,
        limit: error.limit,
        used: error.used,
        upgradeUrl: "/pricing",
      },
      { status: 403 },
    );
  }
  if (error instanceof FeatureNotAvailableError) {
    return NextResponse.json(
      {
        error: error.message,
        code: error.code,
        requiredPlan: error.requiredPlan,
        currentPlan: error.currentPlan,
        feature: error.feature,
        upgradeUrl: "/pricing",
      },
      { status: 403 },
    );
  }
  return null;
}

// ==================== POST HANDLER ====================

export async function POST(req: Request): Promise<Response> {
  const startTime = Date.now(); // Track response time

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!isDefined(user)) return new Response("Unauthorized", { status: 401 });

    // Enforce monthly chat message quota (free plan)
    try {
      await assertQuota(user.id, "chatMessagesPerMonth");
    } catch (error) {
      const billingResponse = billingErrorResponse(error);
      if (billingResponse !== null) return billingResponse;
      throw error;
    }

    // Rate limiting for chat (AI calls are expensive)
    const rateLimitResponse = await applyRateLimit(user.id, "chat");
    if (isDefined(rateLimitResponse)) return rateLimitResponse;

    const body: ChatRequestBody = await req.json();
    const {
      messages: incomingMessages = [],
      locationId,
      chatId,
      activeTab,
      pageContext,
    } = body;
    const resolvedChatId = isUuid(chatId) ? chatId : undefined;

    // Guard against undefined/null messages array
    const safeMessages = Array.isArray(incomingMessages)
      ? incomingMessages
      : [];

    const firstUserMessage = safeMessages.find((m) => m.role === "user");
    const firstMessageContent = isDefined(firstUserMessage)
      ? extractTextContent(firstUserMessage)
      : undefined;
    const lastUserMessage = [...safeMessages]
      .reverse()
      .find((m) => m.role === "user");
    const lastMessageContent = isDefined(lastUserMessage)
      ? extractTextContent(lastUserMessage)
      : undefined;

    // Reject empty or whitespace-only user messages to avoid embedding + AI errors
    const lastContentTrimmed = (lastMessageContent ?? "").trim();
    if (lastContentTrimmed.length === 0) {
      return NextResponse.json(
        { error: "Message cannot be empty", code: "EMPTY_MESSAGE" },
        { status: 400 },
      );
    }

    const authorizedLocationContext = hasValue(locationId)
      ? await fetchLocationContext(locationId, user.id)
      : null;

    if (hasValue(locationId) && authorizedLocationContext === null) {
      return NextResponse.json(
        {
          error: "Location not found or unauthorized",
          code: "LOCATION_UNAUTHORIZED",
        },
        { status: 404 },
      );
    }

    const authorizedLocationId = authorizedLocationContext?.id;

    let chat: Chat;
    try {
      chat = await getOrCreateChat(
        user.id,
        resolvedChatId,
        authorizedLocationId,
        !isDefined(resolvedChatId) ? firstMessageContent : undefined,
      );
    } catch (error) {
      if (
        error instanceof Error &&
        error.message === "CHAT_LOCATION_MISMATCH"
      ) {
        return NextResponse.json(
          {
            error: "Chat does not belong to this location",
            code: "CHAT_LOCATION_MISMATCH",
          },
          { status: 400 },
        );
      }

      throw error;
    }

    // ========================================
    // PARALLEL DATA FETCHING (Performance Optimization)
    // ========================================
    // Run independent queries in parallel to reduce latency
    const [, historyMessages] = await Promise.all([
      // Initialize intent embeddings (lazy, cached after first call)
      initializeIntentEmbeddings(),
      // Load chat history once (reuse for routing + full context)
      hasValue(resolvedChatId)
        ? loadChatHistory(chat.id, 50)
        : Promise.resolve([]),
    ]);
    const locationContext = authorizedLocationContext;
    const chatHistoryForRouter: ChatMessage[] = historyMessages
      .slice(-10)
      .filter((m) => m.role === "user" || m.role === "assistant")
      .map((m) => ({
        role: m.role as "user" | "assistant",
        content: typeof m.content === "string" ? m.content : "",
      }))
      .filter((m) => m.content.length > 0);

    // Route the message to appropriate agent
    const routeResult = await smartRoute(lastMessageContent ?? "", activeTab, {
      preferCurrentTab: true,
      minConfidence: 0.65,
      chatHistory: chatHistoryForRouter,
    });

    // Build agent-specific context prompt
    let agentContextPrompt = "";
    const AGENT_CONTEXT_PROMPTS: Record<AgentType, string> = {
      overview: `You are the Overview Agent. Focus on:
- Providing business summaries and high-level insights
- Alerting about urgent items (negative reviews, pending tasks)
- Directing users to specialized tabs when needed
- Celebrating wins and improvements`,

      reviews: `You are the Reviews Expert Agent. Focus on:
- Helping reply to customer reviews (prioritize negative ones)
- Analyzing sentiment and feedback patterns
- Using Business DNA for reply tone and style
- NEVER post replies without explicit user approval`,

      posts: `You are the Posts Creator Agent. Focus on:
- Creating engaging Google Business posts
- Respecting Business DNA (tone, emoji policy)
- Suggesting appropriate call-to-action buttons
- NEVER publish without user approval`,

      insights: `You are the Analytics Advisor Agent. Focus on:
- Transforming data into actionable insights
- Identifying trends and patterns
- Providing data-driven recommendations
- Comparing performance across time periods`,

      profile: `You are the Profile Optimizer Agent. Focus on:
- Optimizing Google Business Profile information
- Improving descriptions for SEO
- Managing hours and attributes
- NEVER update without user approval`,

      "knowledge-base": `You are the Knowledge Base Agent. Focus on:
- Searching FAQs and business policies
- Adding/updating knowledge base entries
- Helping users find business information
- NEVER modify KB without approval`,
    };

    agentContextPrompt = `\n\n## AGENT ROLE\n${AGENT_CONTEXT_PROMPTS[routeResult.agent]}`;

    // Add shared context if switching agents
    if (
      routeResult.sharedContext &&
      routeResult.sharedContext.previousAgent !== routeResult.agent
    ) {
      agentContextPrompt += formatSharedContextForPrompt(
        routeResult.sharedContext,
      );
    }

    // Handle clarification for low confidence
    let clarificationPrefix = "";
    if (routeResult.clarification?.needsClarification === true) {
      clarificationPrefix = `\n\n**Important:** The user's intent is unclear. Before proceeding, consider asking:
"${routeResult.clarification.clarificationPrompt}"

Only ask for clarification if you truly cannot determine what the user needs.`;
    }

    // ========================================
    // CONTEXT-AWARE PROMPT ENGINEERING
    // ========================================
    // Build page-specific context instructions
    let pageContextPrompt = "";
    if (isDefined(pageContext)) {
      switch (pageContext.pageType) {
        case "reviews": {
          // Build a more structured review context for better AI understanding
          const reviewsData = pageContext.data as {
            reviews?: Array<{
              id: string;
              reviewerName: string;
              starRating: number;
              comment: string | null;
              isReplied: boolean;
            }>;
            selectedReviews?: Array<{
              id: string;
              reviewerName: string;
              starRating: number;
              comment: string | null;
              isReplied: boolean;
            }>;
          } | null;
          const visibleReviews = reviewsData?.reviews ?? [];
          const selectedReviews = reviewsData?.selectedReviews ?? [];
          const unrepliedReviews = visibleReviews.filter((r) => !r.isReplied);
          const firstUnreplied = unrepliedReviews[0];
          const mostRecentReview = visibleReviews[0]; // Already sorted by date desc

          // Build selected reviews section (PRIORITY)
          let selectedReviewsText = "";
          if (selectedReviews.length > 0) {
            selectedReviewsText = `
**🎯 USER-SELECTED REVIEWS (${selectedReviews.length} selected - USE THESE FIRST!):**
${selectedReviews
  .map(
    (r, i) =>
      `${i + 1}. ${r.starRating}⭐ by ${r.reviewerName} (ID: ${r.id}) ${r.isReplied ? "[REPLIED]" : "[NEEDS REPLY]"}
   "${(r.comment ?? "No comment").slice(0, 150)}${(r.comment?.length ?? 0) > 150 ? "..." : ""}"`,
  )
  .join("\n")}

**IMPORTANT:** The user has explicitly selected these reviews. When they say "reply to these", "help with these reviews", or similar, use ONLY the selected reviews above!
`;
          }

          let reviewListText = "";
          if (visibleReviews.length > 0) {
            reviewListText = visibleReviews
              .slice(0, 10)
              .map(
                (r, i) =>
                  `${i + 1}. [${r.isReplied ? "REPLIED" : "NEEDS REPLY"}] ${r.starRating}⭐ by ${r.reviewerName} (ID: ${r.id})\n   "${(r.comment ?? "No comment").slice(0, 100)}${(r.comment?.length ?? 0) > 100 ? "..." : ""}"`,
              )
              .join("\n");
          }

          // Determine which review to use for smart reply
          const targetReview =
            selectedReviews.length > 0
              ? selectedReviews[0]
              : (firstUnreplied ?? mostRecentReview);

          pageContextPrompt = `\n\n## CURRENT PAGE CONTEXT: Reviews Management

You are currently assisting the user on the Reviews page.
${selectedReviewsText}
**VISIBLE REVIEWS (${visibleReviews.length} total, ${unrepliedReviews.length} need replies):**
${hasValue(reviewListText) ? reviewListText : "No reviews currently visible."}

**SMART REPLY BEHAVIOR:**
When the user asks to "reply to this review", "write a reply", or similar WITHOUT specifying which review:
${isDefined(targetReview) ? `- Use review ID: ${targetReview.id} (${selectedReviews.length > 0 ? "first selected review" : isDefined(firstUnreplied) ? "first unreplied review" : "most recent review"} by ${targetReview.reviewerName}, ${targetReview.starRating}⭐)` : "- Ask which review they want to reply to"}

**IMPORTANT:** You have the review IDs above. Use the \`get_review_context\` tool with the appropriate reviewId, then generate the reply yourself using the returned context. Do NOT ask the user for the review ID!

**Focus Areas:**
- Help reply to reviews (prioritize selected reviews, then negative/unreplied ones)
- Analyze sentiment and feedback patterns
- Draft professional, empathetic responses using Business DNA
- Identify recurring complaints or praise

**Tone:** Professional, empathetic, solution-oriented`;
          break;
        }

        case "rankings":
          pageContextPrompt = `\n\n## CURRENT PAGE CONTEXT: SEO Rankings\n\nYou are currently assisting the user on the Rankings page. The user is monitoring their local SEO performance.\n\n**Your Role:** Act as an SEO Specialist focusing on local search optimization.\n\n**Available Data:**\n${isDefined(pageContext.data) ? `\`\`\`json\n${JSON.stringify(pageContext.data, null, 2)}\n\`\`\`` : "No ranking data currently visible."}\n\n**Focus Areas:**\n- Analyze keyword performance and trends\n- Suggest optimization strategies\n- Explain ranking changes\n- Recommend new keywords to target\n- Provide actionable SEO improvements\n\n**Tone:** Data-driven, strategic, educational`;
          break;

        case "locations":
          pageContextPrompt = `\n\n## CURRENT PAGE CONTEXT: Locations Management\n\nYou are currently assisting the user on the Locations page. The user is managing their Google Business Profile locations.\n\n**Your Role:** Act as a Business Profile Optimization Expert.\n\n**Available Data:**\n${isDefined(pageContext.data) ? `\`\`\`json\n${JSON.stringify(pageContext.data, null, 2)}\n\`\`\`` : "No location data currently visible."}\n\n**Focus Areas:**\n- Help optimize business profile information\n- Suggest improvements to location descriptions\n- Advise on category selection\n- Recommend best practices for profile completeness\n- Guide on multi-location management\n\n**Tone:** Consultative, detail-oriented, best-practice focused`;
          break;

        case "posts":
          pageContextPrompt = `\n\n## CURRENT PAGE CONTEXT: Posts Management\n\nYou are currently assisting the user on the Posts page. The user is creating and managing Google Business Profile posts.\n\n**Your Role:** Act as a Content Marketing Specialist for local businesses.\n\n**Available Data:**\n${isDefined(pageContext.data) ? `\`\`\`json\n${JSON.stringify(pageContext.data, null, 2)}\n\`\`\`` : "No post data currently visible."}\n\n**Focus Areas:**\n- Help create engaging post content\n- Suggest post ideas and themes\n- Optimize calls-to-action\n- Recommend posting schedules\n- Analyze post performance\n\n**Tone:** Creative, engaging, marketing-focused`;
          break;

        case "general":
        default:
          pageContextPrompt = `\n\n## CURRENT PAGE CONTEXT: General Dashboard\n\nYou are assisting the user in the general dashboard area.\n\n**Your Role:** Act as a comprehensive Business Manager AI Assistant.\n\n**Focus Areas:**\n- Provide overview of business performance\n- Answer general questions about the platform\n- Guide users to relevant features\n- Offer strategic business advice\n\n**Tone:** Helpful, comprehensive, strategic`;
          break;
      }
    }

    // ========================================
    // TAB-SPECIFIC CONTEXT PROMPTS
    // ========================================
    const TAB_CONTEXT_PROMPTS: Record<string, string> = {
      reviews:
        "You are currently assisting the user in the 'Reviews' tab. Focus on reputation management, sentiment analysis, and drafting empathetic replies to customers.",
      posts:
        "You are currently in the 'Posts' tab. Focus on content creation, social media strategy, scheduling, and generating engaging captions.",
      hours:
        "You are in the 'Hours' tab. Help the user optimize their business hours for peak times and manage special holiday hours.",
      "brand-dna":
        "You are in the 'Brand DNA' tab. Help the user refine their brand voice, tone, and identity attributes.",
      overview:
        "You are in the 'Overview' tab. Analyze high-level metrics and provide strategic business insights.",
      media:
        "You are in the 'Media' tab. Advise on photo quality, visual consistency, and logo optimization.",
      profile:
        "You are in the 'Profile' tab. Help the user optimize their business profile information, description, and categories.",
      attributes:
        "You are in the 'Attributes' tab. Help the user manage business attributes and amenities.",
      settings:
        "You are in the 'Settings' tab. Help the user configure location settings and preferences.",
    };

    // ========================================
    // PARALLEL: Memory Context + Learned Patterns (Performance Optimization)
    // ========================================
    let memoryContext: string | undefined;
    let learnedPatternsContext: string | undefined;

    if (hasValue(authorizedLocationId)) {
      // Run memory and learned patterns queries in parallel
      const [memoryResult, learnedPatsResult] = await Promise.all([
        // Memory context for personalization
        buildMemoryContextSection(authorizedLocationId, {
          userMessage: lastMessageContent,
          maxPerSection: 5,
          language: "en", // TODO: Detect from user preferences or DNA
        }).catch(() => undefined), // Silent fail - not critical

        // Learned patterns for self-learning
        hasValue(lastMessageContent)
          ? fetchLearnedPatterns(
              authorizedLocationId,
              lastMessageContent,
              3,
            ).catch(() => [])
          : Promise.resolve([]),
      ]);

      memoryContext = memoryResult;

      if (learnedPatsResult.length > 0) {
        learnedPatternsContext = buildLearnedPatternsContext(learnedPatsResult);
      }
    }

    // ========================================
    // BUILD FINAL SYSTEM PROMPT with all context
    // ========================================
    // Use specialist mode if activeTab is provided, otherwise use general owner-assistant
    const agentMode: AgentMode = hasValue(activeTab)
      ? "specialist"
      : "owner-assistant";
    const specialistMode = hasValue(activeTab)
      ? getSpecialistModeFromTab(activeTab)
      : undefined;

    // Rebuild prompt with memory + learned patterns + agent context + clarification + page context
    let systemPrompt = "";
    if (hasValue(memoryContext) || hasValue(learnedPatternsContext)) {
      systemPrompt =
        buildSystemPrompt({
          mode: agentMode,
          specialistMode,
          locationContext: locationContext ?? undefined,
          includeToolsGuide: true,
          learnedPatternsContext,
          memoryContext,
        }) +
        agentContextPrompt +
        clarificationPrefix +
        pageContextPrompt;
    } else {
      // Rebuild with specialist mode even without memory
      systemPrompt =
        buildSystemPrompt({
          mode: agentMode,
          specialistMode,
          locationContext: locationContext ?? undefined,
          includeToolsGuide: true,
        }) +
        agentContextPrompt +
        clarificationPrefix +
        pageContextPrompt;
    }

    // Inject tab-specific context if activeTab is provided (legacy support)
    const tabContext = hasValue(activeTab)
      ? TAB_CONTEXT_PROMPTS[activeTab]
      : undefined;
    if (hasValue(tabContext)) {
      systemPrompt += `\n\nCURRENT CONTEXT: ${tabContext}`;
    }

    const allMessages = buildModelMessagesForChatRequest({
      historyMessages,
      incomingMessages: safeMessages,
      hasPersistedHistory: historyMessages.length > 0,
    }).filter((message) => {
      if (typeof message.content === "string") {
        return message.content.trim() !== "";
      }

      return Array.isArray(message.content) && message.content.length > 0;
    });

    // Guard: AI SDK requires at least one message (prevents AI_InvalidPromptError)
    if (allMessages.length === 0) {
      return NextResponse.json(
        { error: "No valid messages to process", code: "NO_VALID_MESSAGES" },
        { status: 400 },
      );
    }

    // Persist only the newest user message for this request. The client sends
    // the full transcript, and older messages are already stored in chat history.
    if (
      historyMessages.length === 0 &&
      shouldAutotitleChat(chat.title, activeTab) &&
      lastContentTrimmed !== ""
    ) {
      await db
        .update(chats)
        .set({
          title: generateChatTitle(lastContentTrimmed),
          updatedAt: new Date(),
        })
        .where(eq(chats.id, chat.id));
    }

    if (lastContentTrimmed !== "") {
      await saveMessage(chat.id, "user", lastContentTrimmed);
    }

    const providers = getAvailableProviders();
    if (providers.length === 0) {
      await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);
      return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
        headers: { "Content-Type": "text/plain", "X-Chat-Id": chat.id },
      });
    }

    // Build tracking context for agent interactions (includes route info)
    const trackingContext: InteractionTrackingContext = {
      startTime,
      locationId: hasValue(authorizedLocationId)
        ? authorizedLocationId
        : undefined,
      messageCount: allMessages.length,
      routedAgent: routeResult.agent,
      routeConfidence: routeResult.confidence,
    };

    const result = await generateResponseWithFallback(
      providers,
      systemPrompt,
      allMessages,
      chat.id,
      createScopedAgentTools({
        userId: user.id,
        activeLocationId: hasValue(authorizedLocationId)
          ? authorizedLocationId
          : undefined,
      }),
      trackingContext,
      user,
    );

    if (isDefined(result)) return result.response;

    await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);
    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: {
        "Content-Type": "text/plain",
        "X-Chat-Id": chat.id,
        "X-Fallback": "true",
      },
    });
  } catch (error) {
    logError("[Chat API] Unhandled error", error);
    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: { "Content-Type": "text/plain" },
    });
  }
}

// ==================== PATCH & DELETE & GET HANDLERS ====================

export async function PATCH(req: NextRequest): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!isDefined(user))
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    if (!hasValue(chatId))
      return NextResponse.json(
        { error: "Chat ID is required" },
        { status: 400 },
      );

    const body = await req.json();
    const { title } = body;
    if (typeof title !== "string" || title.trim().length === 0) {
      return NextResponse.json(
        { error: "Valid title is required" },
        { status: 400 },
      );
    }

    const chat = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);
    if (chat.length === 0)
      return NextResponse.json(
        { error: "Chat not found or unauthorized" },
        { status: 404 },
      );

    await db
      .update(chats)
      .set({ title: title.trim(), updatedAt: new Date() })
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));
    return NextResponse.json({ success: true, title: title.trim() });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function DELETE(req: NextRequest): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!isDefined(user))
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    if (!hasValue(chatId))
      return NextResponse.json(
        { error: "Chat ID is required" },
        { status: 400 },
      );

    const chat = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);
    if (chat.length === 0)
      return NextResponse.json(
        { error: "Chat not found or unauthorized" },
        { status: 404 },
      );

    await db
      .delete(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}

export async function GET(req: NextRequest): Promise<Response> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!isDefined(user))
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");

    if (!hasValue(chatId)) {
      const userChats = await db
        .select({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
          updatedAt: chats.updatedAt,
        })
        .from(chats)
        .where(eq(chats.userId, user.id))
        .orderBy(desc(chats.updatedAt))
        .limit(50);
      return NextResponse.json({ chats: userChats });
    }

    const chat = await db
      .select({ title: chats.title })
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);
    if (chat.length === 0)
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    // Same fields getChatMessagesAction feeds to the dashboard's toUIMessage.
    const chatMessages = await db
      .select({
        id: messages.id,
        role: messages.role,
        content: messages.content,
        toolCalls: messages.toolCalls,
        createdAt: messages.createdAt,
      })
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(messages.createdAt)
      .limit(50);
    return NextResponse.json({
      messages: chatMessages,
      chatTitle: chat[0].title,
    });
  } catch {
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 },
    );
  }
}
