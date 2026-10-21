/**
 * 🧪 Notification Service Unit Tests - NNH AI Studio
 *
 * Full coverage tests for notification settings management.
 * Tests all business logic, edge cases, and error scenarios.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { getNotificationSettings } from "@/lib/services/notification-service";
import { mockDb } from "../../setup";

describe("Notification Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset mockDb chain
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
    mockDb.insert.mockReturnThis();
    mockDb.values.mockReturnThis();
    mockDb.returning.mockResolvedValue([]);
    mockDb.update.mockReturnThis();
    mockDb.set.mockReturnThis();
  });

  describe("getNotificationSettings", () => {
    it("should return existing settings when they exist", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["email"],
        newReviews: [],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await getNotificationSettings("user-123");

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockSettings);
      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.from).toHaveBeenCalled();
      expect(mockDb.where).toHaveBeenCalled();
    });

    it("should create default settings when they don't exist", async () => {
      const mockNewSettings = {
        id: "settings-new",
        userId: "user-new",
        urgentReviews: ["email"],
        newReviews: [],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // First query returns empty (no existing settings)
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert returns new settings
      mockDb.returning.mockResolvedValueOnce([mockNewSettings]);

      const result = await getNotificationSettings("user-new");

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mockNewSettings);
      expect(mockDb.insert).toHaveBeenCalled();
      expect(mockDb.values).toHaveBeenCalledWith({
        userId: "user-new",
        urgentReviews: ["email"],
        newReviews: [],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
      });
    });

    it("should handle database errors gracefully", async () => {
      mockDb.limit.mockRejectedValueOnce(
        new Error("Database connection failed"),
      );

      const result = await getNotificationSettings("user-error");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Database connection failed");
      expect(result.data).toBeUndefined();
    });

    it("should handle empty user ID by creating default settings", async () => {
      const mockNewSettings = {
        id: "settings-empty",
        userId: "",
        urgentReviews: ["email"],
        newReviews: [],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([]);
      mockDb.returning.mockResolvedValueOnce([mockNewSettings]);

      // TypeScript will catch this, but test runtime behavior
      const result = await getNotificationSettings("");

      expect(result.success).toBe(true);
      expect(result.data?.userId).toBe("");
      // Should create settings even with empty userId (validation is caller's responsibility)
    });
  });
});
