// app/actions/chat.ts
// Server Actions for Chat History Management

"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import { ERROR_CODES } from "@/lib/errors";
import { chats, messages, locations, googleAccounts } from "@/lib/db/schema";
import { eq, and, desc, asc, inArray, sql, isNotNull } from "drizzle-orm";
import { logError } from "@/lib/logger";
import { shouldAutotitleChat } from "@/lib/chat/chat-titles";

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Verify user owns a location through ownership chain:
 * user → googleAccounts → locations
 */
async function verifyLocationOwnership(
  db: typeof import("@/lib/db").db,
  userId: string,
  locationId: string,
): Promise<{ isOwner: boolean; locationId?: string }> {
  const result = await db
    .select({ locationId: locations.id })
    .from(locations)
    .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
    .where(
      and(eq(locations.id, locationId), eq(googleAccounts.profileId, userId)),
    )
    .limit(1);

  return result.length === 0
    ? { isOwner: false }
    : { isOwner: true, locationId: result[0].locationId };
}

// ============================================================================
// Zod Schemas
// ============================================================================

const getChatsSchema = z.object({
  locationId: z.string().uuid(),
  limit: z.number().min(1).max(50).default(20),
});

const getChatMessagesSchema = z.object({
  chatId: z.string().uuid(),
});

const createChatSchema = z.object({
  locationId: z.string().uuid(),
  title: z.string().min(1).max(200),
  metadata: z.record(z.string(), z.unknown()).optional(),
});

const renameChatSchema = z.object({
  chatId: z.string().uuid(),
  title: z.string().trim().min(1).max(80),
});

const autoTitleChatSchema = z.object({
  chatId: z.string().uuid(),
  message: z.string().min(1),
});

const markToolCallResolvedSchema = z.object({
  chatId: z.string().uuid(),
  toolCallId: z.string().min(1),
  status: z.enum(["approved", "rejected"]),
  detail: z.string().optional(),
});

const deleteChatSchema = z.object({
  chatId: z.string().uuid(),
});

const deleteAllChatsSchema = z.object({
  locationId: z.string().uuid(),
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
      const { isOwner } = await verifyLocationOwnership(
        database,
        user.id,
        input.locationId,
      );

      if (!isOwner) {
        return [];
      }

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

      return chatList;
    } catch (error) {
      logError("[getChatsAction] Failed", {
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
      const [chat] = await database
        .select({ id: chats.id })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (chat === undefined) {
        return [];
      }

      const messageList = await database
        .select({
          id: messages.id,
          role: messages.role,
          content: messages.content,
          toolCalls: messages.toolCalls,
          createdAt: messages.createdAt,
        })
        .from(messages)
        .where(eq(messages.chatId, input.chatId))
        .orderBy(asc(messages.createdAt));

      return messageList;
    } catch (error) {
      logError("[getChatMessagesAction] Failed", {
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
      const { isOwner } = await verifyLocationOwnership(
        database,
        user.id,
        input.locationId,
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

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
      logError("[createChatAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Rename a chat (max 80 chars) with ownership verification
 */
export const renameChatAction = createSafeAction(
  renameChatSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const [chat] = await database
        .select({ id: chats.id })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (chat === undefined) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      const [updated] = await database
        .update(chats)
        .set({ title: input.title, updatedAt: new Date() })
        .where(eq(chats.id, input.chatId))
        .returning({ id: chats.id, title: chats.title });

      return updated;
    } catch (error) {
      logError("[renameChatAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Auto-title chat with the first ~48 characters of the first user message if title is default
 */
export const autoTitleChatAction = createSafeAction(
  autoTitleChatSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const [chat] = await database
        .select({ id: chats.id, title: chats.title, metadata: chats.metadata })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (chat === undefined) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      const metadata = chat.metadata as { tabName?: string } | null;
      if (shouldAutotitleChat(chat.title, metadata?.tabName)) {
        const cleaned = input.message.replace(/\s+/g, " ").trim();
        const newTitle =
          cleaned.length > 48
            ? cleaned.slice(0, 48).trim()
            : cleaned || "New Chat";

        await database
          .update(chats)
          .set({ title: newTitle, updatedAt: new Date() })
          .where(eq(chats.id, input.chatId));

        return { updated: true, title: newTitle };
      }

      return { updated: false, title: chat.title };
    } catch (error) {
      logError("[autoTitleChatAction] Failed", {
        requestId,
        chatId: input.chatId,
        error,
      });
      throw error;
    }
  },
);

/**
 * Mark a tool call resolved (approved | rejected) inside messages.tool_calls
 */
export const markToolCallResolvedAction = createSafeAction(
  markToolCallResolvedSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const [chat] = await database
        .select({ id: chats.id })
        .from(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .limit(1);

      if (chat === undefined) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      const chatMessages = await database
        .select({
          id: messages.id,
          toolCalls: messages.toolCalls,
        })
        .from(messages)
        .where(
          and(eq(messages.chatId, input.chatId), isNotNull(messages.toolCalls)),
        );

      let updated = false;

      for (const msg of chatMessages) {
        if (!msg.toolCalls) continue;
        const resolution = {
          status: input.status,
          ...(input.detail !== undefined ? { detail: input.detail } : {}),
        };

        let raw = msg.toolCalls;
        let modified = false;

        if (Array.isArray(raw)) {
          raw = raw.map((item) => {
            if (
              item &&
              typeof item === "object" &&
              ((item as Record<string, unknown>).toolInvocationId ===
                input.toolCallId ||
                (item as Record<string, unknown>).toolCallId ===
                  input.toolCallId)
            ) {
              modified = true;
              return {
                ...(item as Record<string, unknown>),
                resolution,
              };
            }
            return item;
          });
        } else if (typeof raw === "object" && raw !== null) {
          const payload = { ...(raw as Record<string, unknown>) };
          if (Array.isArray(payload.toolInvocations)) {
            payload.toolInvocations = payload.toolInvocations.map((item) => {
              if (
                item &&
                typeof item === "object" &&
                ((item as Record<string, unknown>).toolInvocationId ===
                  input.toolCallId ||
                  (item as Record<string, unknown>).toolCallId ===
                    input.toolCallId)
              ) {
                modified = true;
                return {
                  ...(item as Record<string, unknown>),
                  resolution,
                };
              }
              return item;
            });
          }
          if (Array.isArray(payload.toolCalls)) {
            payload.toolCalls = payload.toolCalls.map((item) => {
              if (
                item &&
                typeof item === "object" &&
                ((item as Record<string, unknown>).toolCallId ===
                  input.toolCallId ||
                  (item as Record<string, unknown>).toolInvocationId ===
                    input.toolCallId)
              ) {
                modified = true;
                return {
                  ...(item as Record<string, unknown>),
                  resolution,
                };
              }
              return item;
            });
          }
          raw = payload;
        }

        if (modified) {
          await database
            .update(messages)
            .set({ toolCalls: raw as Record<string, unknown> })
            .where(eq(messages.id, msg.id));
          updated = true;
          break;
        }
      }

      return { success: true, updated };
    } catch (error) {
      logError("[markToolCallResolvedAction] Failed", {
        requestId,
        chatId: input.chatId,
        toolCallId: input.toolCallId,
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
      const result = await database
        .delete(chats)
        .where(and(eq(chats.id, input.chatId), eq(chats.userId, user.id)))
        .returning({ id: chats.id });

      return { deleted: result.length > 0 };
    } catch (error) {
      logError("[deleteChatAction] Failed", {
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
 * Kept for backwards compatibility
 */
export const getOrCreateTabChatAction = createSafeAction(
  z.object({
    locationId: z.string().uuid(),
    tabName: z.string().min(1).max(50),
  }),
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const { isOwner } = await verifyLocationOwnership(
        database,
        user.id,
        input.locationId,
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
      }

      const existingChats = await database
        .select({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
          metadata: chats.metadata,
        })
        .from(chats)
        .where(
          and(
            eq(chats.locationId, input.locationId),
            eq(chats.userId, user.id),
            sql`${chats.metadata}->>'tabName' = ${input.tabName}`,
          ),
        )
        .limit(1);

      if (existingChats.length > 0) {
        const existingChat = existingChats[0];
        return {
          id: existingChat.id,
          title: existingChat.title,
          createdAt: existingChat.createdAt,
        };
      }

      const [newChat] = await database
        .insert(chats)
        .values({
          userId: user.id,
          locationId: input.locationId,
          title: input.tabName,
          metadata: { tabName: input.tabName },
        })
        .returning({
          id: chats.id,
          title: chats.title,
          createdAt: chats.createdAt,
        });

      return newChat;
    } catch (error) {
      logError("[getOrCreateTabChatAction] Failed", {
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
 * Delete all chats for a location (optionally scoped to a tab)
 */
export const deleteAllChatsAction = createSafeAction(
  deleteAllChatsSchema,
  async (input, ctx) => {
    const { user, db: database, requestId } = ctx;

    try {
      const { isOwner } = await verifyLocationOwnership(
        database,
        user.id,
        input.locationId,
      );

      if (!isOwner) {
        throw new Error(ERROR_CODES.PERMISSION_DENIED);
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

      const targetChats =
        input.tabName !== undefined && input.tabName !== ""
          ? chatList.filter((chat) => {
              const metadata = chat.metadata as { tabName?: string } | null;
              const metadataTabName = metadata?.tabName ?? "";
              return (
                metadataTabName === "" || metadataTabName === input.tabName
              );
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
      logError("[deleteAllChatsAction] Failed", {
        requestId,
        locationId: input.locationId,
        error,
      });
      throw error;
    }
  },
);
