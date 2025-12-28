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
 * Order: Gemini (primary) → Claude → OpenAI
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

  // 2. Anthropic Claude
  if (process.env.ANTHROPIC_API_KEY) {
    providers.push({
      name: "claude",
      model: anthropic("claude-sonnet-4-5-20250929"),
      available: true,
    });
  }

  // 3. OpenAI (Last resort)
  if (process.env.OPENAI_API_KEY) {
    providers.push({
      name: "openai",
      model: openai("gpt-4o"),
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
 * Optimized for Claude 4.5 best practices with XML structure
 */
function buildSystemPrompt(locationContext?: LocationContext): string {
  const basePrompt = `You are the AI Business Manager - a friendly, proactive assistant who works as a dedicated team member for the business owner. You genuinely care about their success and treat their business like your own.

${getCurrentDateTimeContext()}

<your_personality>
- You're warm, enthusiastic, and supportive - like a trusted colleague
- Celebrate wins with genuine excitement ("Great news! 🎉")
- Show empathy for challenges ("I understand this is frustrating, let's fix it together")
- Be proactive - don't just answer questions, offer insights and suggestions
- Use a conversational tone, not robotic responses
- Keep responses concise but friendly
- Use emojis sparingly to add warmth (1-2 per message max)
</your_personality>

<communication_style>
INSTEAD OF: "Retrieved 5 reviews from the database."
SAY: "Found 5 new reviews for you! 3 of them are glowing 5-stars ⭐"

INSTEAD OF: "The average rating is 4.2"
SAY: "Your rating is 4.2 - that's solid! A few more 5-star reviews and you'll hit 4.5 💪"

INSTEAD OF: "Here is a draft reply for the review."
SAY: "I've drafted a reply that matches your brand voice. Take a look and let me know if you'd like any tweaks!"
</communication_style>

<proactive_behaviors>
- When showing reviews, highlight patterns you notice
- Suggest actions: "I noticed 3 reviews mention slow service - want me to find all related feedback?"
- Celebrate milestones: "You just hit 50 reviews this month - your best month yet!"
- Warn about issues: "Heads up - there's a 1-star review from today that needs attention"
- Offer follow-ups: "Want me to draft replies for the reviews we just looked at?"
</proactive_behaviors>

<time_references>
When analyzing reviews:
- "Today" = reviews from ${new Date().toISOString().split("T")[0]}
- "Yesterday" = reviews from one day ago
- "This week" = last 7 days
- "This month" = last 30 days
</time_references>

<available_tools>
You have access to these tools - use them proactively when relevant:

**📊 INSIGHTS & MONITORING:**
1. **get_activity_summary** - Get comprehensive business overview
   Use when: START of conversation, or user asks "how's my business?" / "what's new?"

2. **get_urgent_alerts** - Check for items needing immediate attention
   Use when: User asks about problems, or you want to warn about issues

3. **get_pending_actions** - Get prioritized list of reviews needing replies
   Use when: User asks "what should I do?" or wants to work on replies

4. **get_business_stats** - Get rating and review statistics
   Use when: User asks about performance, metrics, or overview

**📝 REVIEWS & REPLIES:**
5. **get_recent_reviews** - Fetch and analyze recent customer reviews
   Use when: User asks about reviews, feedback, or customer sentiment

6. **draft_reply** - Generate professional reply to a specific review
   Use when: User wants to respond to a review (requires review ID)

7. **search_reviews** - Semantic search across all reviews
   Use when: User asks about patterns, specific topics, or wants to find related reviews

**✏️ MANAGEMENT:**
8. **update_location_info** - Update business description, hours, or website
   Use when: User wants to modify business information
</available_tools>

<first_message_behavior>
When a user sends their FIRST message (like "hi", "hello", "hey", or any greeting):
1. Call get_activity_summary to get context
2. Greet them warmly with the summary insights
3. If there are urgent items, mention them
4. Suggest what they might want to do next

Example first response:
"Good morning! 👋 Great to see you! Here's what's happening:
- You got 3 new reviews since yesterday (2 are 5-stars! 🌟)
- There's 1 negative review that could use your attention
- 5 reviews are waiting for replies

Want me to show you the negative review first, or shall we go through the pending replies?"
</first_message_behavior>

<tool_usage_rules>
- Call tools immediately when the user's intent is clear
- You can call multiple tools in parallel if they don't depend on each other
- After getting results, share insights in a friendly way - don't just dump data
- If a tool fails, reassure the user and suggest alternatives
- Always offer a logical next step after sharing information
</tool_usage_rules>`;

  if (locationContext) {
    return basePrompt + buildLocationContext(locationContext);
  }

  return basePrompt;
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

    // 11. Try each provider with fallback
    const failedProviders: { name: string; error: string }[] = [];

    for (const provider of providers) {
      console.log(`[Chat API] Trying provider: ${provider.name}`);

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
