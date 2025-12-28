// app/api/chat/route.ts
import { openai } from "@ai-sdk/openai";
import { streamText } from "ai";
import { db } from "@/lib/db";
import { chats, messages, locations } from "@/lib/db/schema";
import { agentTools } from "@/lib/ai/tools";
import { eq, and, desc } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { LocationSettings, BusinessDNA } from "@/lib/db/schema";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

// ==================== TYPE DEFINITIONS ====================

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequestBody {
  messages: ChatMessage[];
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
3. Get business statistics and metrics`;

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
): Promise<ChatMessage[]> {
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

    // 6. Combine messages (excluding system - we pass it separately)
    const allMessages: ChatMessage[] = [...historyMessages, ...incomingMessages];

    // 7. Save user messages
    for (const msg of incomingMessages) {
      if (msg.role === "user") {
        await saveMessage(chat.id, msg.role, msg.content);
      }
    }

    // 8. Validate API key
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured" },
        { status: 500 }
      );
    }

    // 9. Stream Text with Tools
    const result = streamText({
      model: openai("gpt-4o"),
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

    return result.toTextStreamResponse({
      headers: {
        "X-Chat-Id": chat.id,
      },
    });
  } catch (error) {
    console.error("[Chat API] Error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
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
