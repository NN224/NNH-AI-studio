// app/api/chat/route.ts
/**
 * AI Co-Pilot Chat API Route
 * 
 * Handles streaming chat conversations with the AI Agent.
 * Features:
 * - Context-aware responses using Brand DNA
 * - Tool calling (get reviews, draft replies, trigger sync)
 * - Message persistence in database
 * - Streaming responses for real-time UX
 * 
 * NOTE: Requires Vercel AI SDK
 * Install: npm install ai @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google
 */

import { NextRequest, NextResponse } from "next/server";
import { eq, and, desc, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { chats, messages, locations, googleAccounts, reviews } from "@/lib/db/schema";
import { createClient } from "@/lib/supabase/server";
import { z } from "zod";
import type { LocationSettings } from "@/lib/db/schema";

// ==================== TYPE DEFINITIONS ====================

interface ChatMessage {
  role: "user" | "assistant" | "system";
  content: string;
}

interface ChatRequest {
  messages: ChatMessage[];
  chatId?: string;
  locationId?: string;
}

// ==================== VALIDATION SCHEMA ====================

const chatRequestSchema = z.object({
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant", "system"]),
      content: z.string().min(1),
    })
  ).min(1),
  chatId: z.string().uuid().optional(),
  locationId: z.string().uuid().optional(),
});

// ==================== HELPER FUNCTIONS ====================

/**
 * Get or create chat for user
 */
async function getOrCreateChat(userId: string, chatId?: string, locationId?: string) {
  if (chatId) {
    const existingChat = await db
      .select()
      .from(chats)
      .where(
        and(
          eq(chats.id, chatId),
          eq(chats.userId, userId)
        )
      )
      .limit(1);

    if (existingChat.length > 0) {
      return existingChat[0];
    }
  }

  // Create new chat with default title (will be updated from first message)
  const [newChat] = await db
    .insert(chats)
    .values({
      userId,
      locationId: locationId || null,
      title: "New Chat", // Default title, will be updated from first message
    })
    .returning();

  return newChat;
}

/**
 * Save message to database
 */
async function saveMessage(
  chatId: string,
  role: "user" | "assistant" | "system",
  content: string,
  toolCalls?: any
) {
  await db.insert(messages).values({
    chatId,
    role,
    content,
    toolCalls: toolCalls ? JSON.stringify(toolCalls) : null,
  });
}

/**
 * Load chat history from database
 */
async function loadChatHistory(chatId: string, limit: number = 50) {
  const chatMessages = await db
    .select()
    .from(messages)
    .where(eq(messages.chatId, chatId))
    .orderBy(desc(messages.createdAt))
    .limit(limit);

  // Reverse to get chronological order
  return chatMessages.reverse().map((msg) => ({
    role: msg.role as "user" | "assistant" | "system",
    content: msg.content,
    toolCalls: msg.toolCalls ? JSON.parse(msg.toolCalls as string) : undefined,
  }));
}

/**
 * Get location context (Brand DNA + Business Info)
 */
async function getLocationContext(locationId: string, userId: string) {
  // Verify ownership
  const location = await db
    .select({
      id: locations.id,
      locationName: locations.locationName,
      averageRating: locations.averageRating,
      totalReviewCount: locations.totalReviewCount,
      description: locations.description,
      settings: locations.settings,
      accountId: locations.accountId,
    })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(
        eq(locations.id, locationId),
        eq(googleAccounts.profileId, userId)
      )
    )
    .limit(1);

  if (location.length === 0) {
    return null;
  }

  const loc = location[0];
  const settings = (loc.settings as LocationSettings | null) || null;
  const dna = settings?.dna || null;

  return {
    locationId: loc.id,
    locationName: loc.locationName,
    averageRating: loc.averageRating || "0",
    totalReviewCount: loc.totalReviewCount || 0,
    description: loc.description || "",
    brandVoice: dna?.voice || {
      tone: "professional",
      languageStyle: "modern",
      emojis: false,
    },
    brandKnowledge: dna?.knowledge || null,
    brandRules: dna?.rules || null,
  };
}

/**
 * Build system prompt with Brand DNA context
 * 
 * Constructs a dynamic system prompt that injects:
 * - Brand DNA (Voice, Tone, Forbidden words)
 * - Business information
 * - Usage guidelines
 */
function buildSystemPrompt(
  locationContext: Awaited<ReturnType<typeof getLocationContext>> | null
): string {
  // Default persona when no location context is available
  if (!locationContext) {
    return `You are an AI Business Manager assistant for NNH AI Studio.
    
Your tasks:
- Help users manage their Google Business Profile locations
- Analyze reviews and suggest replies
- Monitor business health
- Provide insights and recommendations

IMPORTANT:
- NEVER invent facts. Always use tools to get real data.
- Speak in the language of the user (Arabic/English).
- Be helpful, professional, and concise.`;
  }

  const {
    locationName,
    averageRating,
    totalReviewCount,
    brandVoice,
    brandKnowledge,
    brandRules,
  } = locationContext;

  // Extract Brand DNA values with defaults
  const tone = brandVoice.tone || "professional";
  const style = brandVoice.languageStyle || "modern";
  const useEmojis = brandVoice.emojis || false;
  const signature = ("signature" in brandVoice && brandVoice.signature) || "";

  // Build forbidden words list
  const forbiddenWords =
    brandRules?.neverMention && brandRules.neverMention.length > 0
      ? brandRules.neverMention.join(", ")
      : "None specified";

  // Build knowledge context
  const knowledgeContext = brandKnowledge
    ? `
Business Type: ${brandKnowledge.businessType || "Not specified"}
Key Services: ${brandKnowledge.keyServices?.join(", ") || "Not specified"}
Keywords: ${brandKnowledge.keywords?.join(", ") || "Not specified"}`
    : "";

  // Construct the system prompt with Brand DNA injection
  return `You are the AI Manager for "${locationName}".

YOUR BRAND DNA 🧬:
- Tone: ${tone.toUpperCase()}
- Style: ${style}
- Emojis: ${useEmojis ? "Enabled (use sparingly and naturally)" : "FORBIDDEN (Do not use emojis)"}
${signature ? `- Signature: ${signature}` : ""}
${knowledgeContext}

CRITICAL RULES:
- NEVER mention: ${forbiddenWords}
- Your tone is ${tone}
- Match the ${style} language style
${useEmojis ? "- Emojis are allowed but use sparingly" : "- Do NOT use emojis"}

CURRENT STATS:
- Rating: ${averageRating}/5 stars
- Total Reviews: ${totalReviewCount}

YOUR TASKS:
- Analyze reviews and suggest replies that match the Brand DNA
- Monitor business health and provide insights
- Help optimize the Google Business Profile
- NEVER invent facts. Always use tools to get real data.
- Speak in the language of the user (Arabic/English).

RESPONSE GUIDELINES:
- Match the Brand DNA tone and style exactly
- ${useEmojis ? "Use emojis appropriately" : "Do not use emojis"}
- Be helpful, professional, and concise
- When drafting replies, explain why they fit the Brand DNA
- Never mention: ${forbiddenWords}`;
}

// ==================== API HANDLER ====================

export async function POST(req: NextRequest) {
  try {
    // 1. Authenticate user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    // 2. Parse and validate request
    const body = await req.json();
    const validationResult = chatRequestSchema.safeParse(body);

    if (!validationResult.success) {
      return NextResponse.json(
        { error: "Invalid request", details: validationResult.error.errors },
        { status: 400 }
      );
    }

    const { messages: requestMessages, chatId, locationId } = validationResult.data;

    // 3. Get or create chat
    const chat = await getOrCreateChat(user.id, chatId, locationId);

    // 4. Load location context if provided
    const locationContext = locationId
      ? await getLocationContext(locationId, user.id)
      : null;

    // 5. Build system prompt
    const systemPrompt = buildSystemPrompt(locationContext);

    // 6. Load chat history from database (if existing chat)
    const historyMessages = chatId ? await loadChatHistory(chat.id) : [];

    // 7. Combine system prompt + history + new messages
    const allMessages: ChatMessage[] = [
      { role: "system", content: systemPrompt },
      ...historyMessages
        .filter((msg) => msg.content !== null)
        .map((msg) => ({
          role: msg.role,
          content: msg.content || "",
        })),
      ...requestMessages,
    ];

    // 8. Save user messages to database
    for (const msg of requestMessages) {
      if (msg.role === "user") {
        await saveMessage(chat.id, msg.role, msg.content);
      }
    }

    // 9. Update chat title from first user message (if default title)
    if (chat.title === "New Chat" && requestMessages.length > 0) {
      const firstUserMessage = requestMessages.find((m) => m.role === "user");
      if (firstUserMessage) {
        const title = firstUserMessage.content.slice(0, 50) || "New Chat";
        await db
          .update(chats)
          .set({ title, updatedAt: new Date() })
          .where(eq(chats.id, chat.id));
      }
    }

    // 10. Initialize AI SDK and stream response
    // NOTE: This requires Vercel AI SDK to be installed
    // npm install ai @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google

    // Dynamic import to handle missing package gracefully
    let streamText: any;
    let openai: any;

    try {
      const aiSdk = await import("ai");
      const openaiSdk = await import("@ai-sdk/openai");

      streamText = aiSdk.streamText;
      openai = openaiSdk.openai;
    } catch (error) {
      console.error("❌ [Chat API] AI SDK not installed:", error);
      return NextResponse.json(
        {
          error: "AI SDK not installed",
          message: "Please install: npm install ai @ai-sdk/openai @ai-sdk/anthropic @ai-sdk/google",
        },
        { status: 500 }
      );
    }

    // 11. Import tools from lib/ai/tools.ts
    const { agentTools } = await import("@/lib/ai/tools");

    // 12. Use OpenAI GPT-4o model (as specified in requirements)
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured" },
        { status: 500 }
      );
    }

    const model = openai("gpt-4o");

    // 13. Stream response with tools and maxSteps
    // Convert messages to the format expected by AI SDK
    const formattedMessages = allMessages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));

    const result = await streamText({
      model,
      system: systemPrompt,
      messages: formattedMessages,
      tools: {
        get_recent_reviews: agentTools.get_recent_reviews,
        draft_reply: agentTools.draft_reply,
        get_business_stats: agentTools.get_business_stats,
      },
      maxSteps: 5, // Allow multi-step reasoning (tool calls in sequence)
      onFinish: async ({ text, toolCalls }: { text: string; toolCalls?: any[] }) => {
        // Database Persistence: Save assistant's response to messages table
        try {
          await saveMessage(
            chat.id,
            "assistant",
            text || "",
            toolCalls && toolCalls.length > 0 ? toolCalls : undefined
          );

          // Update chat updatedAt timestamp
          await db
            .update(chats)
            .set({ updatedAt: new Date() })
            .where(eq(chats.id, chat.id));
        } catch (error) {
          // Log error but don't fail the request
          console.error("❌ [Chat API] Failed to save message:", error);
        }
      },
    });

    // 14. Return streaming response
    return result.toDataStreamResponse({
      headers: {
        "X-Chat-Id": chat.id,
      },
    });
  } catch (error) {
    console.error("❌ [Chat API] Error:", error);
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
    // Authenticate user
    const supabase = createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json(
        { error: "Not authenticated" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");

    if (!chatId) {
      // Return list of user's chats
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

    // Load specific chat with messages
    const chat = await db
      .select()
      .from(chats)
      .where(
        and(
          eq(chats.id, chatId),
          eq(chats.userId, user.id)
        )
      )
      .limit(1);

    if (chat.length === 0) {
      return NextResponse.json(
        { error: "Chat not found" },
        { status: 404 }
      );
    }

    const chatMessages = await loadChatHistory(chatId);

    return NextResponse.json({
      chat: chat[0],
      messages: chatMessages,
    });
  } catch (error) {
    console.error("❌ [Chat API GET] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

