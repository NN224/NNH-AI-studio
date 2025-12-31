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
import { applyRateLimit } from "@/lib/rate-limit";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

// ==================== PROVIDER CONFIGURATION ====================

interface ProviderConfig {
  name: string;
  model: LanguageModel;
  available: boolean;
}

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

interface ChatRequestBody {
  messages: IncomingMessage[];
  locationId?: string;
  chatId?: string;
}

// ==================== HELPER FUNCTIONS ====================

function isPartsMessage(message: IncomingMessage): message is PartsMessage {
  return "parts" in message && Array.isArray(message.parts);
}

function extractTextContent(message: IncomingMessage): string {
  if (isPartsMessage(message)) {
    return message.parts
      .filter((part) => part.type === "text" && typeof part.text === "string")
      .map((part) => part.text)
      .join("");
  }
  return message.content || "";
}

/**
 * Filters out empty messages to prevent Gemini 400 Errors
 */
function convertToModelMessages(messages: IncomingMessage[]): ModelMessage[] {
  return messages
    .map((msg) => {
      const content = extractTextContent(msg);
      // Ensure role is strictly typed
      const role = (["user", "assistant", "system"].includes(msg.role)
        ? msg.role
        : "user") as "user" | "assistant" | "system";

      return { role, content };
    })
    .filter((msg) => msg.content.trim() !== ""); // Remove empty messages
}

function generateChatTitle(firstMessage: string): string {
  const cleaned = firstMessage.replace(/\s+/g, " ").trim().slice(0, 50);
  if (cleaned.length <= 40) return cleaned || "New Chat";
  const truncated = cleaned.slice(0, 40);
  const lastSpace = truncated.lastIndexOf(" ");
  return (lastSpace > 20 ? truncated.slice(0, lastSpace) : truncated) + "...";
}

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

    if (existingChat.length > 0) return existingChat[0];
  }

  const title = firstMessage ? generateChatTitle(firstMessage) : "New Chat";
  const [newChat] = await db
    .insert(chats)
    .values({ userId, locationId: locationId || null, title })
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
  toolCalls?: unknown
) {
  // Don't save empty noise unless it's a tool call
  if (!content.trim() && !toolCalls) return;

  await db.insert(messages).values({
    chatId,
    role,
    content,
    toolCalls: toolCalls ? (toolCalls as Record<string, unknown>) : null,
  });
}

/**
 * Filters out empty history messages to prevent Gemini 400 Errors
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

  return chatMessages
    .reverse()
    .map((msg) => ({
      role: msg.role as "user" | "assistant" | "system",
      content: msg.content || "",
    }))
    .filter((msg) => msg.content.trim() !== ""); // Remove empty history
}

// Type for location with relations
interface LocationWithRelations {
  locationName: string;
  primaryCategory: string | null;
  description: string | null;
  phone: string | null;
  websiteUrl: string | null;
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

async function fetchLocationContext(
  locationId: string,
  userId: string
): Promise<LocationContext | null> {
  const locationData = await db.query.locations.findFirst({
    where: eq(locations.id, locationId),
    with: {
      account: { columns: { profileId: true } },
      businessDna: {
        with: {
          knowledgeBase: {
            limit: 20,
          },
        },
      },
    },
  }) as LocationWithRelations | undefined;

  if (!locationData || locationData?.account?.profileId !== userId) return null;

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
      faq: (dna.knowledgeBase as Array<{ question: string; answer: string; category: string | null }> | null)?.map((kb: { question: string; answer: string; category: string | null }) => ({
        question: kb.question,
        answer: kb.answer,
        category: kb.category || null,
      })) || [],
    },
  };
}

function shouldFallback(error: unknown): boolean {
  if (!(error instanceof Error)) return true;
  const message = error.message.toLowerCase();
  return [
    "rate limit", "quota", "capacity", "overloaded", "timeout",
    "503", "529", "too many requests", "resource exhausted"
  ].some((err) => message.includes(err));
}

async function generateResponseWithFallback(
  providers: ProviderConfig[],
  systemPrompt: string,
  messages: ModelMessage[],
  chatId: string
): Promise<{ response: Response; providerName: string } | null> {
  const failedProviders: { name: string; error: string }[] = [];

  for (const provider of providers) {
    try {
      const systemWithCaching = provider.name === "claude"
        ? {
            role: "system" as const,
            content: systemPrompt,
            providerOptions: { anthropic: { cacheControl: { type: "ephemeral" } } },
          }
        : systemPrompt;

      // Ensure messages are valid before sending
      const validMessages = messages.filter(m => {
        if (typeof m.content === "string") return m.content.trim() !== "";
        return Array.isArray(m.content) && m.content.length > 0;
      });

      const result = streamText({
        model: provider.model,
        system: systemWithCaching,
        messages: validMessages,
        tools: agentTools,
        onFinish: async ({ text, toolCalls }) => {
          try {
            await saveMessage(
              chatId,
              "assistant",
              text || "",
              toolCalls && toolCalls.length > 0 ? toolCalls : undefined
            );
            await db.update(chats).set({ updatedAt: new Date() }).where(eq(chats.id, chatId));
          } catch (error) {
            console.error("Failed to save message:", error);
          }
        },
      });

      const fullStreamIterator = result.fullStream[Symbol.asyncIterator]();
      const firstChunk = await fullStreamIterator.next();

      if (!firstChunk.done && firstChunk.value.type === "error") {
        const errorChunk = firstChunk.value as { type: "error"; error: unknown };
        throw new Error(JSON.stringify(errorChunk.error));
      }

      const response = result.toUIMessageStreamResponse({
        headers: { "X-Chat-Id": chatId, "X-AI-Provider": provider.name },
      });

      return { response, providerName: provider.name };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : String(error);
      console.error(`[Chat API] ${provider.name} failed:`, errorMessage);
      failedProviders.push({ name: provider.name, error: errorMessage });
      if (shouldFallback(error)) continue;
      else break;
    }
  }

  console.error("[Chat API] All providers failed:", failedProviders);
  return null;
}

// ==================== POST HANDLER ====================

export async function POST(req: Request) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response("Unauthorized", { status: 401 });

    // Rate limiting for chat (AI calls are expensive)
    const rateLimitResponse = await applyRateLimit(user.id, "chat");
    if (rateLimitResponse) return rateLimitResponse;

    const body: ChatRequestBody = await req.json();
    const { messages: incomingMessages, locationId, chatId } = body;

    const firstUserMessage = incomingMessages.find((m) => m.role === "user");
    const firstMessageContent = firstUserMessage ? extractTextContent(firstUserMessage) : undefined;

    const chat = await getOrCreateChat(
      user.id,
      chatId,
      locationId,
      !chatId ? firstMessageContent : undefined
    );

    let locationContext: LocationContext | null = null;
    if (locationId) {
      locationContext = await fetchLocationContext(locationId, user.id);
    }
    const systemPrompt = buildSystemPrompt(locationContext || undefined);

    const historyMessages = chatId ? await loadChatHistory(chat.id) : [];
    const convertedIncoming = convertToModelMessages(incomingMessages);

    // Ensure ALL messages combined are also filtered
    const allMessages: ModelMessage[] = [...historyMessages, ...convertedIncoming]
      .filter(m => {
        if (typeof m.content === "string") return m.content.trim() !== "";
        return Array.isArray(m.content) && m.content.length > 0;
      });

    // Save incoming user messages
    for (const msg of incomingMessages) {
      if (msg.role === "user") {
        const content = extractTextContent(msg);
        await saveMessage(chat.id, msg.role, content);
      }
    }

    const providers = getAvailableProviders();
    if (providers.length === 0) {
      await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);
      return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
        headers: { "Content-Type": "text/plain", "X-Chat-Id": chat.id },
      });
    }

    const result = await generateResponseWithFallback(
      providers,
      systemPrompt,
      allMessages,
      chat.id
    );

    if (result) return result.response;

    await saveMessage(chat.id, "assistant", GRACEFUL_FALLBACK_RESPONSES.chat);
    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: { "Content-Type": "text/plain", "X-Chat-Id": chat.id, "X-Fallback": "true" },
    });

  } catch (error) {
    console.error("[Chat API] Error:", error);
    return new Response(GRACEFUL_FALLBACK_RESPONSES.chat, {
      headers: { "Content-Type": "text/plain" },
    });
  }
}

// ==================== PATCH & DELETE & GET HANDLERS ====================

export async function PATCH(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    if (!chatId) return NextResponse.json({ error: "Chat ID is required" }, { status: 400 });

    const body = await req.json();
    const { title } = body;
    if (!title || typeof title !== "string" || !title.trim()) {
      return NextResponse.json({ error: "Valid title is required" }, { status: 400 });
    }

    const chat = await db.select().from(chats).where(and(eq(chats.id, chatId), eq(chats.userId, user.id))).limit(1);
    if (chat.length === 0) return NextResponse.json({ error: "Chat not found or unauthorized" }, { status: 404 });

    await db.update(chats).set({ title: title.trim(), updatedAt: new Date() }).where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));
    return NextResponse.json({ success: true, title: title.trim() });
  } catch (error) {
    console.error("[Chat API PATCH] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");
    if (!chatId) return NextResponse.json({ error: "Chat ID is required" }, { status: 400 });

    const chat = await db.select().from(chats).where(and(eq(chats.id, chatId), eq(chats.userId, user.id))).limit(1);
    if (chat.length === 0) return NextResponse.json({ error: "Chat not found or unauthorized" }, { status: 404 });

    await db.delete(chats).where(and(eq(chats.id, chatId), eq(chats.userId, user.id)));
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[Chat API DELETE] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

export async function GET(req: NextRequest) {
  try {
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const chatId = searchParams.get("chatId");

    if (!chatId) {
      const userChats = await db
        .select({ id: chats.id, title: chats.title, createdAt: chats.createdAt, updatedAt: chats.updatedAt })
        .from(chats)
        .where(eq(chats.userId, user.id))
        .orderBy(desc(chats.updatedAt))
        .limit(50);
      return NextResponse.json({ chats: userChats });
    }

    const chat = await db.select().from(chats).where(and(eq(chats.id, chatId), eq(chats.userId, user.id))).limit(1);
    if (chat.length === 0) return NextResponse.json({ error: "Chat not found" }, { status: 404 });

    const chatMessages = await db.select().from(messages).where(eq(messages.chatId, chatId)).orderBy(messages.createdAt).limit(50);
    return NextResponse.json({ messages: chatMessages, chatTitle: chat[0].title });
  } catch (error) {
    console.error("[Chat API GET] Error:", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
