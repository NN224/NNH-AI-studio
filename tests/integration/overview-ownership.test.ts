/**
 * 🧪 Overview Server Actions Integration Tests - NNH AI Studio
 *
 * Verifies that Server Actions in the Overview tab correctly enforce ownership.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { triggerDailyBrief } from "@/app/actions/daily-brief";
import {
  getChatsAction,
  getChatMessagesAction,
  createChatAction,
  getOrCreateTabChatAction,
  saveChatMessagesAction,
  deleteChatAction,
  deleteAllChatsAction,
} from "@/app/actions/chat";
import { ERROR_CODES } from "@/lib/errors";

// Mock database
const mockDb = {
  select: jest.fn().mockReturnThis(),
  from: jest.fn().mockReturnThis(),
  innerJoin: jest.fn().mockReturnThis(),
  leftJoin: jest.fn().mockReturnThis(),
  where: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  insert: jest.fn().mockReturnThis(),
  values: jest.fn().mockReturnThis(),
  returning: jest.fn().mockReturnThis(),
  update: jest.fn().mockReturnThis(),
  set: jest.fn().mockReturnThis(),
  delete: jest.fn().mockReturnThis(),
};

// =============================================================================
// Integration Tests
// =============================================================================

describe("Overview Server Actions - Ownership Enforcement", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("triggerDailyBrief", () => {
    it("should return error if user does not own the location", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await triggerDailyBrief({
        locationId: "00000000-0000-0000-0000-000000000000",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });
  });

  describe("Chat Actions (Ownership via ctx.db queries)", () => {
    it("getChatsAction returns empty array if no ownership found", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await getChatsAction({
        locationId: "00000000-0000-0000-0000-000000000000",
        limit: 20,
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });

    it("createChatAction returns error if no ownership found", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await createChatAction({
        locationId: "00000000-0000-0000-0000-000000000000",
        title: "Test Chat",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    it("getOrCreateTabChatAction returns error if no ownership found", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await getOrCreateTabChatAction({
        locationId: "00000000-0000-0000-0000-000000000000",
        tabName: "Overview",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    it("deleteAllChatsAction returns error if no ownership found", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await deleteAllChatsAction({
        locationId: "00000000-0000-0000-0000-000000000000",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });
  });

  describe("Chat Record Ownership (via userId check)", () => {
    it("getChatMessagesAction returns empty if chat does not belong to user", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await getChatMessagesAction({
        chatId: "00000000-0000-0000-0000-000000000000",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
    });

    it("saveChatMessagesAction returns error if chat does not belong to user", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await saveChatMessagesAction({
        chatId: "00000000-0000-0000-0000-000000000000",
        messages: [{ role: "user", content: "hi" }],
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe(ERROR_CODES.PERMISSION_DENIED);
    });

    it("deleteChatAction returns deleted: false if chat does not belong to user", async () => {
      // @ts-expect-error - Mock DB for testing
      mockDb.returning.mockResolvedValueOnce([]);

      const result = await deleteChatAction({
        chatId: "00000000-0000-0000-0000-000000000000",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ deleted: false });
    });
  });
});
