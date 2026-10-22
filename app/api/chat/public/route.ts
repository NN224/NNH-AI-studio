// app/api/chat/public/route.ts
// Public chat API for the support widget (no auth required)

import { streamText, type LanguageModel } from "ai";
import {
  AI_CONFIG,
  CLAUDE_MODEL_ID,
  GEMINI_MODEL_ID,
  anthropic,
  google,
  hasAnthropicKey,
  hasGoogleKey,
} from "@/lib/ai/config";
import { db } from "@/lib/db";
import {
  widgetChatSessions,
  widgetChatMessages,
  profiles,
} from "@/lib/db/schema";
import { eq, desc, sql } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import { applyRateLimit, getClientIp } from "@/lib/rate-limit";
import {
  getVisitorModePrompt,
  getUserModePrompt,
} from "@/lib/ai/prompts/widget-mode";
import { createHash } from "crypto";
import { z } from "zod";
import { logError, logWarn } from "@/lib/logger";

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

interface WidgetMessage {
  role: "user" | "assistant";
  content: string;
}

const MAX_BODY_CHARS = 200_000;
const MAX_MESSAGE_CHARS = 2000;
const HISTORY_LIMIT = 10;

// Only the latest user message is trusted from the client; history comes from the DB.
// The array cap is loose because useChat sends the whole transcript every turn.
const requestBodySchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(["user", "assistant", "system"]),
        content: z.string().optional(),
        parts: z
          .array(z.object({ type: z.string(), text: z.string().optional() }))
          .optional(),
      }),
    )
    .min(1)
    .max(200),
  sessionId: z.string().trim().min(1).max(100),
  locale: z.enum(["en", "ar"]).optional(),
  pageUrl: z.string().max(500).optional(),
});

// Helper to extract text content from AI SDK message format
function getMessageContent(message: {
  content?: string;
  parts?: { type: string; text?: string }[];
}): string {
  // If content is directly available, use it
  if (hasValue(message.content)) {
    return message.content;
  }
  // If parts array is available, extract text from it
  if (Array.isArray(message.parts) && message.parts.length > 0) {
    return message.parts
      .filter((part) => part.type === "text")
      .map((part) => part.text ?? "")
      .join("");
  }
  return "";
}

// ==================== HELPER FUNCTIONS ====================

function hashIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 16);
}

async function getOrCreateSession(
  sessionId: string,
  ipHash: string,
  locale: string,
  userId?: string,
): Promise<typeof widgetChatSessions.$inferSelect> {
  // Try to find existing session
  const existing = await db.query.widgetChatSessions.findFirst({
    where: eq(widgetChatSessions.sessionId, sessionId),
  });

  if (existing !== null && existing !== undefined) {
    // Update last activity and potentially link to user
    await db
      .update(widgetChatSessions)
      .set({
        lastActivityAt: new Date(),
        ...(hasValue(userId) && existing.userId === null ? { userId } : {}),
        locale,
      })
      .where(eq(widgetChatSessions.id, existing.id));

    return existing;
  }

  // Create new session
  const [newSession] = await db
    .insert(widgetChatSessions)
    .values({
      sessionId,
      ipHash,
      userId: userId ?? null,
      locale,
      startedAt: new Date(),
      lastActivityAt: new Date(),
      messageCount: 0,
    })
    .returning();

  return newSession;
}

async function saveWidgetMessage(
  dbSessionId: string,
  role: "user" | "assistant",
  content: string,
): Promise<void> {
  if (content.trim() === "") return;

  await db.insert(widgetChatMessages).values({
    sessionId: dbSessionId,
    role,
    content,
  });

  // Increment message count using SQL
  await db
    .update(widgetChatSessions)
    .set({
      messageCount: sql`${widgetChatSessions.messageCount} + 1`,
      lastActivityAt: new Date(),
    })
    .where(eq(widgetChatSessions.id, dbSessionId));
}

async function loadChatHistory(
  dbSessionId: string,
  limit: number = 20,
): Promise<WidgetMessage[]> {
  const messages = await db.query.widgetChatMessages.findMany({
    where: eq(widgetChatMessages.sessionId, dbSessionId),
    orderBy: [desc(widgetChatMessages.createdAt)],
    limit,
  });

  return messages
    .reverse()
    .filter((m) => m.role === "user" || m.role === "assistant")
    .map((m) => ({
      role: m.role as "user" | "assistant",
      content: m.content,
    }));
}

function shouldFallback(error: unknown): boolean {
  if (error instanceof Error) {
    const message = error.message.toLowerCase();
    return (
      message.includes("rate limit") ||
      message.includes("quota") ||
      message.includes("timeout") ||
      message.includes("503") ||
      message.includes("529") ||
      message.includes("overloaded")
    );
  }
  return false;
}

// ==================== MAIN POST HANDLER ====================

export async function POST(request: NextRequest): Promise<Response> {
  const startTime = Date.now();

  try {
    // 1. Get client IP for rate limiting
    const clientIp = getClientIp(request);
    const ipHash = hashIp(clientIp);

    // 2. Apply rate limiting (15 requests/minute per IP)
    const rateLimitResponse = await applyRateLimit(ipHash, "widget");
    if (rateLimitResponse !== null && rateLimitResponse !== undefined)
      return rateLimitResponse;

    // 3. Parse and validate request body
    const rawBody = await request.text();
    const parsed =
      rawBody.length <= MAX_BODY_CHARS
        ? requestBodySchema.safeParse(JSON.parse(rawBody || "null"))
        : null;
    if (parsed === null || !parsed.success) {
      return NextResponse.json(
        { error: "Missing or invalid fields: sessionId and messages" },
        { status: 400 },
      );
    }
    const { messages, sessionId, locale = "en", pageUrl } = parsed.data;

    // Validate last message (handle both content and parts format)
    const lastMessage = messages[messages.length - 1];
    const lastMessageContent = getMessageContent(lastMessage);
    if (
      lastMessage.role !== "user" ||
      !hasValue(lastMessageContent) ||
      lastMessageContent.length > MAX_MESSAGE_CHARS
    ) {
      return NextResponse.json(
        { error: "Last message must be a user message with content" },
        { status: 400 },
      );
    }

    // 4. Check if user is authenticated (optional - don't fail if not)
    let userContext: { name?: string; plan?: string } | undefined;
    let userId: string | undefined;

    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user !== null && user !== undefined) {
        userId = user.id;
        // Get user profile for context
        const profile = await db.query.profiles.findFirst({
          where: eq(profiles.id, user.id),
        });

        if (profile !== null && profile !== undefined) {
          userContext = {
            name: hasValue(profile.fullName) ? profile.fullName : undefined,
            plan: hasValue(profile.subscriptionTier)
              ? profile.subscriptionTier
              : "free",
          };
        }
      }
    } catch {
      // Auth check failed - continue without user context (visitor mode)
      logWarn("Widget: No auth session, continuing as visitor");
    }

    // 5. Get or create session
    const session = await getOrCreateSession(sessionId, ipHash, locale, userId);

    // 6. Save user message
    await saveWidgetMessage(session.id, "user", lastMessageContent);

    // 7. Build system prompt
    const systemPrompt =
      userContext !== undefined
        ? getUserModePrompt(locale, userContext)
        : getVisitorModePrompt(locale);

    // Add page context if provided
    const contextualPrompt = hasValue(pageUrl)
      ? `${systemPrompt}\n\n<current_page>${pageUrl}</current_page>`
      : systemPrompt;

    // 8. Get available providers
    const providers = getAvailableProviders();
    if (providers.length === 0) {
      return NextResponse.json(
        { error: "No AI providers configured" },
        { status: 500 },
      );
    }

    // 9. Build history from the DB (includes the user message saved above)
    const aiMessages = await loadChatHistory(session.id, HISTORY_LIMIT);

    // 10. Try providers with fallback
    for (const provider of providers) {
      try {
        const systemWithCaching =
          provider.name === "claude"
            ? {
                role: "system" as const,
                content: contextualPrompt,
                providerOptions: {
                  anthropic: { cacheControl: { type: "ephemeral" } },
                },
              }
            : contextualPrompt;

        const result = streamText({
          model: provider.model,
          system: systemWithCaching,
          messages: aiMessages,
          maxOutputTokens: AI_CONFIG.maxOutputTokens.chat,
          ...(provider.name === "claude"
            ? { providerOptions: AI_CONFIG.providerOptions }
            : {}),
          // No tools for widget chat - simple Q&A only
          onFinish: async ({ text }) => {
            try {
              await saveWidgetMessage(session.id, "assistant", text ?? "");
            } catch {
              // Silent fail - saving is not critical
            }
          },
        });

        // Check for immediate errors
        const fullStreamIterator = result.fullStream[Symbol.asyncIterator]();
        const firstChunk = await fullStreamIterator.next();

        if (firstChunk.done !== true && firstChunk.value.type === "error") {
          const errorChunk = firstChunk.value as {
            type: "error";
            error: unknown;
          };
          throw new Error(JSON.stringify(errorChunk.error));
        }

        // Return streaming response
        const response = result.toUIMessageStreamResponse({
          headers: {
            "X-Session-Id": sessionId,
            "X-AI-Provider": provider.name,
            "X-Response-Time": (Date.now() - startTime).toString(),
          },
        });

        return response;
      } catch (error) {
        if (shouldFallback(error)) continue;
        throw error;
      }
    }

    // All providers failed
    return NextResponse.json(
      {
        error: "AI service temporarily unavailable",
        message:
          locale === "ar"
            ? "الخدمة غير متاحة حالياً. يرجى المحاولة لاحقاً."
            : "Service temporarily unavailable. Please try again later.",
      },
      { status: 503 },
    );
  } catch (error) {
    logError("Widget chat error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message:
          error instanceof Error ? error.message : "Unknown error occurred",
      },
      { status: 500 },
    );
  }
}

// ==================== GET: Load chat history ====================

export async function GET(request: NextRequest): Promise<Response> {
  try {
    // Same per-IP widget budget as POST
    const ipHash = hashIp(getClientIp(request));
    const rateLimitResponse = await applyRateLimit(ipHash, "widget");
    if (rateLimitResponse !== null && rateLimitResponse !== undefined)
      return rateLimitResponse;

    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("sessionId");

    if (!hasValue(sessionId)) {
      return NextResponse.json(
        { error: "sessionId is required" },
        { status: 400 },
      );
    }

    // Find session
    const session = await db.query.widgetChatSessions.findFirst({
      where: eq(widgetChatSessions.sessionId, sessionId),
    });

    if (session === null || session === undefined) {
      return NextResponse.json({ messages: [] });
    }

    // Load messages
    const chatMessages = await loadChatHistory(session.id);

    return NextResponse.json({
      messages: chatMessages,
      messageCount: session.messageCount,
      locale: session.locale,
    });
  } catch (error) {
    logError("Widget chat history error:", error);
    return NextResponse.json(
      { error: "Failed to load chat history" },
      { status: 500 },
    );
  }
}
