// app/api/chat/route.ts
import { openai } from "@ai-sdk/openai";
import { google } from "@ai-sdk/google";
import { anthropic } from "@ai-sdk/anthropic";
import { streamText, type LanguageModel } from "ai";
import type { ModelMessage } from "@ai-sdk/provider-utils";
import { db } from "@/lib/db";
import { chats, messages, locations } from "@/lib/db/schema";
import { agentTools } from "@/lib/ai/tools";
import { GRACEFUL_FALLBACK_RESPONSES } from "@/lib/ai/adapter";
import { eq, and, desc } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { BusinessDNA } from "@/lib/db/schema";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

// ==================== PROVIDER CONFIGURATION ====================

interface ProviderConfig {
  name: string;
  model: LanguageModel;
  available: boolean;
}

/**
 * Get ordered list of available AI providers for fallback
 */
function getAvailableProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = [];

  // OpenAI
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      name: "openai",
      model: openai("gpt-4o"),
      available: true,
    });
  }

  // Google Gemini
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    providers.push({
      name: "gemini",
      model: google("gemini-2.0-flash-exp"),
      available: true,
    });
  }

  // Anthropic Claude
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      name: "claude",
      model: anthropic("claude-sonnet-4-20250514"),
      available: true,
    });
  }

  return providers;
}

// ==================== TYPE DEFINITIONS ====================

/**
 * Message format with content string (legacy/simple format)
 */
interface ContentMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

/**
 * Message part type for UIMessage format
 */
interface MessagePart {
  type: "text" | "image" | "file" | "tool-invocation" | "tool-result";
  text?: string;
  [key: string]: unknown;
}

/**
 * Message format with parts array (AI SDK v6 UIMessage format)
 */
interface PartsMessage {
  id?: string;
  role: "user" | "assistant" | "system";
  parts: MessagePart[];
}

/**
 * Union type for incoming messages - supports both formats
 */
type IncomingMessage = ContentMessage | PartsMessage;

interface ChatRequestBody {
  messages: IncomingMessage[];
  locationId?: string;
  chatId?: string;
}

interface LocationContext {
  name: string | null;
  category: string | null;
  dna: BusinessDNA | null;
}

// ==================== HELPER FUNCTIONS ====================

/**
 * Type guard to check if a message has parts (UIMessage format)
 */
function isPartsMessage(message: IncomingMessage): message is PartsMessage {
  return "parts" in message && Array.isArray(message.parts);
}

/**
 * Extracts text content from a message, regardless of format
 */
function extractTextContent(message: IncomingMessage): string {
  if (isPartsMessage(message)) {
    // Extract text from parts array
    return message.parts
      .filter((part) => part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("");
  }
  // Simple content format
  return message.content || "";
}

/**
 * Converts incoming messages (any format) to ModelMessage format for streamText
 */
function convertToModelMessages(messages: IncomingMessage[]): ModelMessage[] {
  return messages.map((msg) => {
    const content = extractTextContent(msg);

    switch (msg.role) {
      case "user":
        return { role: "user" as const, content };
      case "assistant":
        return { role: "assistant" as const, content };
      case "system":
        return { role: "system" as const, content };
      default:
        return { role: "user" as const, content };
    }
  });
}

/**
 * Formats the current date and time for the system prompt
 */
function getCurrentDateTimeContext(): string {
  const now = new Date();
  const options: Intl.DateTimeFormatOptions = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    timeZoneName: "short",
  };

  const formattedDate = now.toLocaleDateString("en-US", options);
  const isoDate = now.toISOString().split("T")[0];

  return `Current Date and Time: ${formattedDate} (${isoDate})`;
}

/**
 * Builds the location context section for the system prompt
 */
function buildLocationContext(locationData: LocationContext): string {
  const parts: string[] = [];

  if (locationData.name) {
    parts.push(`Business Name: ${locationData.name}`);
  }

  if (locationData.category) {
    parts.push(`Category: ${locationData.category}`);
  }

  if (locationData.dna) {
    const dna = locationData.dna;

    if (dna.voice?.tone || dna.voice?.languageStyle) {
      parts.push("\nBRAND DNA:");
      if (dna.voice?.tone) {
        parts.push(`Tone: ${dna.voice.tone}`);
      }
      if (dna.voice?.languageStyle) {
        parts.push(`Style: ${dna.voice.languageStyle}`);
      }
    }

    if (dna.rules?.neverMention && dna.rules.neverMention.length > 0) {
      parts.push(`FORBIDDEN WORDS: ${dna.rules.neverMention.join(", ")}`);
    }
  }

  return parts.length > 0 ? `\n\nBUSINESS CONTEXT:\n${parts.join("\n")}` : "";
}

/**
 * Builds the complete system prompt with all context
 */
function buildSystemPrompt(locationContext?: LocationContext): string {
  const basePrompt = `You are an AI Business Manager assistant. You help business owners manage their online presence, respond to customer reviews, and provide insights about their business performance.

${getCurrentDateTimeContext()}

When analyzing reviews:
- "Today" refers to reviews from the current date
- "Yesterday" refers to reviews from one day ago
- "This week" refers to the last 7 days
- "This month" refers to the last 30 days

You have access to tools to:
1. Fetch recent reviews for analysis
2. Draft professional replies to customer reviews
3. Get business statistics and metrics
4. Update location information (description, hours, website)
5. Search reviews semantically to find patterns and insights`;

  if (locationContext) {
    return basePrompt + buildLocationContext(locationContext);
  }

  return basePrompt;
}

/**
 * Gets or creates a chat session
 */
async function getOrCreateChat(
  userId: string,
  chatId?: string,
  locationId?: string
) {
  if (chatId) {
    const existingChat = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, userId)))
      .limit(1);

    if (existingChat.length > 0) {
      return existingChat[0];
    }
  }

  const [newChat] = await db
    .insert(chats)
    .values({
      userId,
      locationId: locationId || null,
      title: "New Chat",
    })
    .returning();

  return newChat;
}

/**
 * Saves a message to the database
 */
async function saveMessage(
  chatId: string,
  role: "user" | "assistant" | "system",
  content: string,
  toolCalls?: unknown
) {
  await db.insert(messages).values({
    chatId,
    role,
    content,
    toolCalls: toolCalls ? JSON.stringify(toolCalls) : null,
  });
}

/**
 * Loads chat history from the database
 */
async function loadChatHistory(
  chatId: string,
  limit: number = 50
): Promise<ModelMessage[]> {
  const chatMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);

  return chatMessages.reverse().map((msg) => ({
    role: msg.role as "user" | "assistant" | "system",
    content: msg.content || "",
  }));
}

/**
 * Fetches location data for context injection
 */
async function fetchLocationContext(
  locationId: string,
  userId: string
): Promise<LocationContext | null> {
  const locationData = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: {
        columns: {
          profileId: true,
        },
      },
    },
  });

  // Verify ownership
  if (locationData?.account?.profileId !== userId) {
    return null;
  }

  return {
    name: locationData.locationName,
    category: locationData.primaryCategory || null,
    dna: (locationData.settings?.dna as BusinessDNA) || null,
  };
}

/**
 * Check if an error should trigger a fallback to the next provider
 */
function shouldFallback(error: unknown): boolean {
  if (!(error instanceof Error)) return true;

  const message = error.message.toLowerCase();

  // Errors that should trigger fallback
  const fallbackErrors = [
    "rate limit",
    "quota",
    "capacity",
    "overloaded",
    "timeout",
    "503",
    "529",
    "too many requests",
    "resource exhausted",
  ];

  return fallbackErrors.some((err) => message.includes(err));
}

// ==================== POST HANDLER ====================

export async function POST(req: Request) {
  try {
    // 1. Auth Check
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return new Response("Unauthorized", { status: 401 });
    }

    // 2. Parse and validate request body
    const body: ChatRequestBody = await req.json();
    const { messages: incomingMessages, locationId, chatId } = body;

    // 3. Get or create chat
    const chat = await getOrCreateChat(user.id, chatId, locationId);

    // 4. Build system prompt with dynamic context
    let locationContext: LocationContext | null = null;

    if (locationId) {
      locationContext = await fetchLocationContext(locationId, user.id);
    }

    const systemPrompt = buildSystemPrompt(locationContext || undefined);

    // 5. Load chat history if chatId exists
    const historyMessages = chatId ? await loadChatHistory(chat.id) : [];

    // 6. Convert incoming messages to ModelMessage format
    const convertedIncoming = convertToModelMessages(incomingMessages);

    // 7. Combine messages (excluding system - we pass it separately)
    const allMessages: ModelMessage[] = [...historyMessages, ...convertedIncoming];

    // 8. Save user messages
    for (const msg of incomingMessages) {
      if (msg.role === "user") {
        const content = extractTextContent(msg);
        await saveMessage(chat.id, msg.role, content);
      }
    }

    // 9. Get available providers for fallback
    const providers = getAvailableProviders();
    console.log(`[Chat API] Available providers: ${providers.map(p => p.name).join(", ") || "none"}`);

    if (providers.length === 0) {
      // No providers configured - return graceful fallback
      console.error("[Chat API] No AI providers configured");

      await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);

      return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
        headers: {
          "Content-Type": "text/plain",
          "X-Chat-Id": chat.id,
        },
      });
    }

    // 10. Try each provider with fallback
    const failedProviders: { name: string; error: string }[] = [];

    for (const provider of providers) {
      console.log(`[Chat API] Trying provider: ${provider.name}`);

      try {
        const result = streamText({
          model: provider.model,
          system: systemPrompt,
          messages: allMessages,
          tools: agentTools,
          onFinish: async ({ text, toolCalls }) => {
            try {
              await saveMessage(
                chat.id,
                "assistant",
                text || "",
                toolCalls && toolCalls.length > 0 ? toolCalls : undefined
              );
              await db
                .update(chats)
                .set({ updatedAt: new Date() })
                .where(eq(chats.id, chat.id));
            } catch (error) {
              console.error("Failed to save message:", error);
            }
          },
        });

        // Check for errors by reading the first chunk from fullStream
        // This will catch API errors (quota, auth, etc.) before we commit to this provider
        const fullStreamIterator = result.fullStream[Symbol.asyncIterator]();
        const firstChunk = await fullStreamIterator.next();

        // Check if the first chunk is an error
        if (!firstChunk.done && firstChunk.value.type === "error") {
          const errorChunk = firstChunk.value as { type: "error"; error: unknown };
          const errorMsg = typeof errorChunk.error === "object" && errorChunk.error !== null
            ? JSON.stringify(errorChunk.error)
            : String(errorChunk.error);
          throw new Error(errorMsg);
        }

        // Provider is working! Return the stream
        console.log(`[Chat API] ✅ Using ${provider.name}, streaming response...`);
        if (failedProviders.length > 0) {
          console.log(`[Chat API] Success after ${failedProviders.length} failed attempt(s)`);
        }

        return result.toUIMessageStreamResponse({
          headers: {
            "X-Chat-Id": chat.id,
            "X-AI-Provider": provider.name,
          },
        });

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : String(error);
        console.error(`[Chat API] ⚠️ ${provider.name} failed:`, errorMessage);

        failedProviders.push({ name: provider.name, error: errorMessage });

        if (shouldFallback(error)) {
          console.log(`[Chat API] Trying next provider...`);
          continue;
        } else {
          console.log(`[Chat API] ❌ Non-recoverable error, not trying fallback`);
          break;
        }
      }
    }

    // All providers failed - return graceful fallback
    console.error("[Chat API] ❌ All providers failed:", failedProviders);

    await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);

    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: {
        "Content-Type": "text/plain",
        "X-Chat-Id": chat.id,
        "X-Fallback": "true",
      },
    });

  } catch (error) {
    console.error("[Chat API] Error:", error);

    // Even on unexpected errors, try to return something graceful
    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: {
        "Content-Type": "text/plain",
      },
    });
  }
}

// ==================== GET HANDLER (Load Chat History) ====================

export async function GET(req: NextRequest) {
  try {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");

    if (!chatId) {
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
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);

    if (chat.length === 0) {
      return NextResponse.json({ error: "Chat not found" }, { status: 404 });
    }

    const chatMessages = await loadChatHistory(chatId);

    return NextResponse.json({
      messages: chatMessages,
      chatTitle: chat[0].title,
    });
  } catch (error) {
    console.error("[Chat API GET] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
