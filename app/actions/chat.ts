// app/actions/chat.ts
// Server Actions for Chat History Management

"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { chats, messages, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, asc, inArray } from "drizzle-orm";

// ============================================================================
// Zod Schemas
// ============================================================================

const getChatsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  limit: z.number().min(1).max(50).default(20),
});

const getChatMessagesSchema = z.object({
  chatId: z.string().uuid("Invalid chat ID"),
});

const createChatSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  title: z.string().min(1).max(200).default("New Chat"),
  metadata: z.record(z.string(), z.unknown()).optional(), // { tabName?: string, ... }
});

const saveChatMessagesSchema = z.object({
  chatId: z.string().uuid("Invalid chat ID"),
  messages: z.array(
    z.object({
      role: z.enum(["user", "assistant", "system", "data"]),
      content: z.string(),
    }),
  ),
});

const deleteChatSchema = z.object({
  chatId: z.string().uuid("Invalid chat ID"),
});

const updateChatTitleSchema = z.object({
  chatId: z.string().uuid("Invalid chat ID"),
  title: z.string().min(1).max(200),
});

const deleteAllChatsSchema = z.object({
  locationId: z.string().uuid("Invalid location ID"),
  tabName: z.string().min(1).max(50).optional(),
});

// ============================================================================
// Safe Actions
// ============================================================================

/**
 * Get all chats for a location
 */
export const getChatsAction = createSafeAction(
  getChatsSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Verify ownership
      const [location] = await database
        .select({ id: locations.id })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (!location) {
        return [];
      }

      // Get chats with message count
      const chatList = await database
        .select({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
          updatedAt: chats.updatedAt,
          metadata: chats.metadata,
        })
        .from(chats)
        .where(
          and(
            eq(chats.locationId, input.locationId),
            eq(chats.userId, user.id),
          ),
        )
        .orderBy(desc(chats.updatedAt))
        .limit(input.limit);

      // Get message count for each chat
      const chatsWithCount = await Promise.all(
        chatList.map(async (chat) => {
          const [countResult] = await database
            .select({
              count: messages.id,
            })
            .from(messages)
            .where(eq(messages.chatId, chat.id));

          return {
            ...chat,
            messageCount: countResult ? 1 : 0, // Simplified - just check if has messages
          };
        }),
      );

      return chatsWithCount;
    } catch (error) {
      console.error("[getChatsAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      return [];
    }
  },
);

/**
 * Get messages for a specific chat
 */
export const getChatMessagesAction = createSafeAction(
  getChatMessagesSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Verify chat ownership
      const [chat] = await database
        .select({ id: chats.id })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (!chat) {
        return [];
      }

      // Get messages
      const messageList = await database
        .select({
          id: messages.id,
          role: messages.role,
          content: messages.content,
          createdAt: messages.createdAt,
        })
        .from(messages)
        .where(eq(messages.chatId, input.chatId))
        .orderBy(asc(messages.createdAt));

      return messageList;
    } catch (error) {
      console.error("[getChatMessagesAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      return [];
    }
  },
);

/**
 * Create a new chat
 */
export const createChatAction = createSafeAction(
  createChatSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Verify ownership
      const [location] = await database
        .select({ id: locations.id })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (!location) {
        throw new Error("Location not found or access denied");
      }

      // Create chat
      const [newChat] = await database
        .insert(chats)
        .values({
          userId: user.id,
          locationId: input.locationId,
          title: input.title,
          metadata: input.metadata || null,
        })
        .returning({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
        });

      return newChat;
    } catch (error) {
      console.error("[createChatAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Save messages to a chat
 */
export const saveChatMessagesAction = createSafeAction(
  saveChatMessagesSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Verify chat ownership
      const [chat] = await database
        .select({ id: chats.id })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (!chat) {
        throw new Error("Chat not found or access denied");
      }

      // Delete existing messages and insert new ones (replace strategy)
      await database.delete(messages).where(eq(messages.chatId, input.chatId));

      if (input.messages.length > 0) {
        await database.insert(messages).values(
          input.messages.map((msg) => ({
            chatId: input.chatId,
            role: msg.role,
            content: msg.content,
          })),
        );
      }

      // Update chat's updatedAt
      await database
        .update(chats)
        .set({ updatedAt: new Date() })
        .where(eq(chats.id, input.chatId));

      return { success: true };
    } catch (error) {
      console.error("[saveChatMessagesAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Delete a chat
 */
export const deleteChatAction = createSafeAction(
  deleteChatSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      console.warn("[deleteChatAction] Starting delete", {
        requestId,
        chatId: input.chatId,
        userId: user.id,
      });

      // Verify chat ownership and delete
      const result = await database
        .delete(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .returning({ id: chats.id });

      console.warn("[deleteChatAction] Delete result", {
        requestId,
        deletedCount: result.length,
        deletedIds: result.map((r) => r.id),
      });

      return { deleted: result.length > 0 };
    } catch (error) {
      console.error("[deleteChatAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Get or create a chat for a specific tab
 * This ensures each tab has its own persistent chat history
 */
export const getOrCreateTabChatAction = createSafeAction(
  z.object({
    locationId: z.string().uuid("Invalid location ID"),
    tabName: z.string().min(1).max(50),
  }),
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Step 1: Verify ownership
      const [location] = await database
        .select({ id: locations.id, locationName: locations.locationName })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (!location) {
        throw new Error("Location not found or access denied");
      }

      // Step 2: Look for existing chat for this tab
      const existingChats = await database
        .select()
        .from(chats)
        .where(
          and(
            eq(chats.locationId, input.locationId),
            eq(chats.userId, user.id),
          ),
        );

      // Find chat with matching tabName in metadata
      const existingChat = existingChats.find((chat) => {
        const metadata = chat.metadata as { tabName?: string } | null;
        return metadata?.tabName === input.tabName;
      });

      if (existingChat) {
        return {
          id: existingChat.id,
          title: existingChat.title,
          createdAt: existingChat.createdAt,
        };
      }

      // Step 3: Create new chat for this tab
      const tabTitles: Record<string, string> = {
        overview: "Overview Chat",
        reviews: "Reviews Chat",
        posts: "Posts Chat",
        insights: "Insights Chat",
        profile: "Profile Chat",
        "knowledge-base": "Knowledge Base Chat",
      };

      const title = tabTitles[input.tabName] || `${input.tabName} Chat`;

      const [newChat] = await database
        .insert(chats)
        .values({
          userId: user.id,
          locationId: input.locationId,
          title,
          metadata: { tabName: input.tabName },
        })
        .returning({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
        });

      return newChat;
    } catch (error) {
      console.error("[getOrCreateTabChatAction] Failed", {
        requestId,
        locationId: input.locationId,
        tabName: input.tabName,
        error,
      });
      throw error;
    }
  },
);

/**
 * Update chat title
 */
export const updateChatTitleAction = createSafeAction(
  updateChatTitleSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const result = await database
        .update(chats)
        .set({ title: input.title, updatedAt: new Date() })
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .returning({ id: chats.id, title: chats.title });

      return result[0] || null;
    } catch (error) {
      console.error("[updateChatTitleAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Delete all chats for a location (optionally scoped to a tab)
 */
export const deleteAllChatsAction = createSafeAction(
  deleteAllChatsSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      // Verify ownership
      const [location] = await database
        .select({ id: locations.id })
        .from(locations)
        .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
        .where(
          and(
            eq(locations.id, input.locationId),
            eq(googleAccounts.profileId, user.id),
          ),
        )
        .limit(1);

      if (!location) {
        throw new Error("Location not found or access denied");
      }

      const chatList = await database
        .select({
          id: chats.id,
          metadata: chats.metadata,
        })
        .from(chats)
        .where(
          and(
            eq(chats.locationId, input.locationId),
            eq(chats.userId, user.id),
          ),
        );

      const targetChats = input.tabName
        ? chatList.filter((chat) => {
            const metadata = chat.metadata as { tabName?: string } | null;
            return !metadata?.tabName || metadata.tabName === input.tabName;
          })
        : chatList;

      const chatIds = targetChats.map((chat) => chat.id);
      if (chatIds.length === 0) {
        return { deleted: 0 };
      }

      await database.delete(messages).where(inArray(messages.chatId, chatIds));
      const deleted = await database
        .delete(chats)
        .where(inArray(chats.id, chatIds))
        .returning({ id: chats.id });

      return { deleted: deleted.length };
    } catch (error) {
      console.error("[deleteAllChatsAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      throw error;
    }
  },
);
