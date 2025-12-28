// app/api/chat/route.ts
import { openai } from "@ai-sdk/openai"; // ✅ Static import
import { streamText, convertToModelMessages } from "ai"; // ✅ Static import
import { db } from "@/lib/db";
import { chats, messages, locations } from "@/lib/db/schema";
import { agentTools } from "@/lib/ai/tools"; // ✅ Import tools directly
import { eq, and, desc } from "drizzle-orm";
import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";
import type { LocationSettings } from "@/lib/db/schema";

// Allow streaming responses up to 30 seconds
export const maxDuration = 30;

// ==================== HELPER FUNCTIONS ====================

async function getOrCreateChat(userId: string, chatId?: string, locationId?: string) {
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

async function loadChatHistory(chatId: string, limit: number = 50) {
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

// ==================== API HANDLER ====================

export async function POST(req: Request) {
  try {
    // 1. Auth Check
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return new Response("Unauthorized", { status: 401 });

    const { messages: history, locationId, chatId } = await req.json();

    // 2. Get or create chat
    const chat = await getOrCreateChat(user.id, chatId, locationId);

    // 3. Load Context (Brand DNA)
    let systemContext = "You are a helpful AI Business Manager.";
  
    if (locationId) {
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
      if (locationData?.account?.profileId === user.id && locationData?.settings?.dna) {
        const dna = locationData.settings.dna as LocationSettings["dna"];
        if (dna) {
          systemContext += `\n\nBRAND DNA:\nTone: ${dna.voice?.tone || "professional"}\nStyle: ${dna.voice?.languageStyle || "modern"}`;
          if (dna.rules?.neverMention && dna.rules.neverMention.length > 0) {
            systemContext += `\nFORBIDDEN WORDS: ${dna.rules.neverMention.join(", ")}`;
          }
        }
      }
    }

    // 4. Load chat history if chatId exists
    const historyMessages = chatId ? await loadChatHistory(chat.id) : [];

    // 5. Combine messages
    const allMessages = [
      { role: "system" as const, content: systemContext },
      ...historyMessages,
      ...history,
    ];

    // 6. Save user messages
    for (const msg of history) {
      if (msg.role === "user") {
        await saveMessage(chat.id, msg.role, msg.content);
      }
    }

    // 7. Stream Text with Tools
    if (!process.env.OPENAI_API_KEY) {
      return NextResponse.json(
        { error: "OPENAI_API_KEY is not configured" },
        { status: 500 }
      );
    }

    // Convert messages to model format
    const modelMessages = await convertToModelMessages(allMessages, {
      tools: agentTools,
    });

    const result = await streamText({
      model: openai("gpt-4o"), // Ensure you have OPENAI_API_KEY in .env
      system: systemContext,
      messages: modelMessages, // ✅ Converted to model format
      tools: agentTools, // ✅ Pass the object directly
      onFinish: async ({ text, toolCalls }) => {
        // Optional: Save to DB here using the helper logic you had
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
    const supabase = createClient();
    const { data: { user } } = await supabase.auth.getUser();
    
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
    console.error("❌ [Chat API GET] Error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
