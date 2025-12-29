// app/api/chat/route.ts
import { google } from "@ai-sdk/google";
import { anthropic } from "@ai-sdk/anthropic";
import { streamText, type LanguageModel } from "ai";
import type { ModelMessage } from "@ai-sdk/provider-utils";
import { db } from "@/lib/db";
import { chats, messages, locations } from "@/lib/db/schema";
import { agentTools } from "@/lib/ai/tools";
import { GRACEFUL_FALLBACK_RESPONSES } from "@/lib/ai/adapter";
import { buildSystemPrompt, type LocationContext } from "@/lib/ai/prompts";
import { eq, and, desc } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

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
 * Order: Gemini (primary) → Claude
 */
function getAvailableProviders(): ProviderConfig[] {
  const providers: ProviderConfig[] = [];

  // 1. Google Gemini (Primary)
  if (process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    providers.push({
      name: "gemini",
      model: google("gemini-2.0-flash"),
      available: true,
    });
  }

  // 2. Anthropic Claude (Fallback)
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      name: "claude",
      model: anthropic("claude-haiku-4-5-20251001"),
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
 * Generates a short title from the first user message
 */
function generateChatTitle(firstMessage: string): string {
  // Clean and truncate the message for a title
  const cleaned = firstMessage
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 50);

  // If the message is short enough, use it directly
  if (cleaned.length <= 40) {
    return cleaned || "New Chat";
  }

  // Otherwise, truncate at the last word boundary
  const truncated = cleaned.slice(0, 40);
  const lastSpace = truncated.lastIndexOf(" ");
  return (lastSpace > 20 ? truncated.slice(0, lastSpace) : truncated) + "...";
}

/**
 * Gets or creates a chat session
 */
async function getOrCreateChat(
  userId: string,
  chatId?: string,
  locationId?: string,
  firstMessage?: string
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

  // Generate title from first message if available
  const title = firstMessage ? generateChatTitle(firstMessage) : "New Chat";

  const [newChat] = await db
    .insert(chats)
    .values({
      userId,
      locationId: locationId || null,
      title,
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
 * Fetches location data with Business DNA for context injection
 */
async function fetchLocationContext(
  locationId: string,
  userId: string
): Promise<LocationContext | null> {
  // Fetch location with business DNA and knowledge base
  const locationData = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: {
        columns: {
          profileId: true,
        },
      },
      businessDna: {
        with: {
          knowledgeBase: {
            orderBy: (kb: { usageCount: number }, { desc }: { desc: (value: number) => unknown }) => [desc(kb.usageCount)],
            limit: 20, // Top 20 most used KB entries
          },
        },
      },
    },
  });

  // Verify ownership
  if (locationData?.account?.profileId !== userId) {
    return null;
  }

  // If no business DNA exists, return minimal context
  if (!locationData.businessDna) {
    return {
      name: locationData.locationName,
      category: locationData.primaryCategory || null,
      description: locationData.description || null,
      phone: locationData.phone || null,
      websiteUrl: locationData.websiteUrl || null,
      dna: null,
    };
  }

  const dna = locationData.businessDna;

  return {
    name: locationData.locationName,
    category: locationData.primaryCategory || null,
    description: locationData.description || null,
    phone: locationData.phone || null,
    websiteUrl: locationData.websiteUrl || null,
    dna: {
      voiceTone: dna.voiceTone,
      languageStyle: dna.languageStyle,
      useEmojis: dna.useEmojis,
      signature: dna.signature || null,
      businessType: dna.businessType,
      keyServices: dna.keyServices as string[],
      keywords: dna.keyServices as string[],
      contactPhone: dna.contactPhone || null,
      contactEmail: dna.contactEmail || null,
      refundPolicy: dna.refundPolicy || null,
      bookingPolicy: dna.bookingPolicy || null,
      neverMention: dna.neverMention as string[],
      allowDiscountOffers: dna.allowDiscountOffers,
      knowledgeBase: dna.knowledgeBase || null,
      // Structured FAQ from knowledge base table
      faq: (dna.knowledgeBase as unknown as Array<{ question: string; answer: string; category: string | null }>)?.map((kb) => ({
        question: kb.question,
        answer: kb.answer,
        category: kb.category || null,
      })) || [],
    },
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

/**
 * Generates AI response with automatic provider fallback
 *
 * Attempts to generate a response using available AI providers in order (Gemini → Claude).
 * If a provider fails with a recoverable error, automatically falls back to the next one.
 *
 * @param providers - List of available AI providers
 * @param systemPrompt - System prompt for the AI
 * @param messages - Conversation history
 * @param chatId - Chat ID for saving messages
 * @returns Response object or null if all providers failed
 */
async function generateResponseWithFallback(
  providers: ProviderConfig[],
  systemPrompt: string,
  messages: ModelMessage[],
  chatId: string
): Promise<{ response: Response; providerName: string } | null> {
  const failedProviders: { name: string; error: string }[] = [];

  for (const provider of providers) {
    try {
      // Build system prompt with Claude prompt caching support
      // For Claude: cache the system prompt to reduce costs on subsequent calls
      // Other providers ignore the providerOptions
      const systemWithCaching = provider.name === "claude"
        ? {
            role: "system" as const,
            content: systemPrompt,
            providerOptions: {
              anthropic: {
                cacheControl: { type: "ephemeral" },
              },
            },
          }
        : systemPrompt;

      const result = streamText({
        model: provider.model,
        system: systemWithCaching,
        messages: messages,
        tools: agentTools,
        onFinish: async ({ text, toolCalls }) => {
          try {
            await saveMessage(
              chatId,
              "assistant",
              text || "",
              toolCalls && toolCalls.length > 0 ? toolCalls : undefined
            );
            await db
              .update(chats)
              .set({ updatedAt: new Date() })
              .where(eq(chats.id, chatId));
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
      const response = result.toUIMessageStreamResponse({
        headers: {
          "X-Chat-Id": chatId,
          "X-AI-Provider": provider.name,
        },
      });

      return { response, providerName: provider.name };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[Chat API] ⚠️ ${provider.name} failed:`, errorMessage);

      failedProviders.push({ name: provider.name, error: errorMessage });

      if (shouldFallback(error)) {
        // Try next provider
        continue;
      } else {
        console.warn(`[Chat API] Non-recoverable error, not trying fallback`);
        break;
      }
    }
  }

  // All providers failed
  console.error("[Chat API] ❌ All providers failed:", failedProviders);
  return null;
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

    // 3. Get first user message for title generation (only for new chats)
    const firstUserMessage = incomingMessages.find((m) => m.role === "user");
    const firstMessageContent = firstUserMessage
      ? extractTextContent(firstUserMessage)
      : undefined;

    // 4. Get or create chat
    const chat = await getOrCreateChat(
      user.id,
      chatId,
      locationId,
      !chatId ? firstMessageContent : undefined
    );

    // 5. Build system prompt with dynamic context
    let locationContext: LocationContext | null = null;

    if (locationId) {
      locationContext = await fetchLocationContext(locationId, user.id);
    }

    const systemPrompt = buildSystemPrompt(locationContext || undefined);

    // 6. Load chat history if chatId exists
    const historyMessages = chatId ? await loadChatHistory(chat.id) : [];

    // 7. Convert incoming messages to ModelMessage format
    const convertedIncoming = convertToModelMessages(incomingMessages);

    // 8. Combine messages (excluding system - we pass it separately)
    const allMessages: ModelMessage[] = [...historyMessages, ...convertedIncoming];

    // 9. Save user messages
    for (const msg of incomingMessages) {
      if (msg.role === "user") {
        const content = extractTextContent(msg);
        await saveMessage(chat.id, msg.role, content);
      }
    }

    // 10. Get available providers for fallback
    const providers = getAvailableProviders();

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

    // 11. Generate response with automatic provider fallback
    const result = await generateResponseWithFallback(
      providers,
      systemPrompt,
      allMessages,
      chat.id
    );

    // If we got a successful response, return it
    if (result) {
      return result.response;
    }

    // All providers failed - return graceful fallback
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

// ==================== PATCH HANDLER (Update Chat Title) ====================

export async function PATCH(req: NextRequest) {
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
      return NextResponse.json(
        { error: "Chat ID is required" },
        { status: 400 }
      );
    }

    const body = await req.json();
    const { title } = body;

    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json(
        { error: "Valid title is required" },
        { status: 400 }
      );
    }

    // Verify ownership before updating
    const chat = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);

    if (chat.length === 0) {
      return NextResponse.json(
        { error: "Chat not found or unauthorized" },
        { status: 404 }
      );
    }

    // Update the chat title
    await db
      .update(chats)
      .set({
        title: title.trim(),
        updatedAt: new Date(),
      })
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));

    return NextResponse.json({ success: true, title: title.trim() });
  } catch (error) {
    console.error("[Chat API PATCH] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// ==================== DELETE HANDLER (Delete Chat) ====================

export async function DELETE(req: NextRequest) {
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
      return NextResponse.json(
        { error: "Chat ID is required" },
        { status: 400 }
      );
    }

    // Verify ownership before deleting
    const chat = await db
      .select()
      .from(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)))
      .limit(1);

    if (chat.length === 0) {
      return NextResponse.json(
        { error: "Chat not found or unauthorized" },
        { status: 404 }
      );
    }

    // Delete the chat (messages will be cascade deleted via foreign key)
    await db
      .delete(chats)
      .where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Chat API DELETE] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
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

    // Get chat messages with full details (id, createdAt, etc.)
    const chatMessages = await db
      .select()
      .from(messages)
      .where(eq(messages.chatId, chatId))
      .orderBy(messages.createdAt)
      .limit(50);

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
