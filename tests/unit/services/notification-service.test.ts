/**
 * 🧪 Notification Service Unit Tests - NNH AI Studio
 *
 * Full coverage tests for notification settings management.
 * Tests all business logic, edge cases, and error scenarios.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  getNotificationSettings,
  updateNotificationSettings,
  shouldNotifyForReview,
  getUsersForDailyDigest,
} from "@/lib/services/notification-service";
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
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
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
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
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
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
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
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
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

  describe("updateNotificationSettings", () => {
    it("should update existing settings with partial data", async () => {
      const existingSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      const updatedSettings = {
        ...existingSettings,
        urgentReviews: ["email"],
        updatedAt: new Date(),
      };

      // Mock existing settings query
      mockDb.limit.mockResolvedValueOnce([existingSettings]);
      // Mock update return
      mockDb.returning.mockResolvedValueOnce([updatedSettings]);

      const result = await updateNotificationSettings({
        userId: "user-123",
        urgentReviews: ["email"],
      });

      expect(result.success).toBe(true);
      expect(result.data?.urgentReviews).toEqual(["email"]);
      expect(mockDb.update).toHaveBeenCalled();
      expect(mockDb.set).toHaveBeenCalled();
    });

    it("should create new settings if they don't exist", async () => {
      const newSettings = {
        id: "settings-new",
        userId: "user-new",
        urgentReviews: ["push"],
        newReviews: ["email"],
        dailyDigest: false,
        digestTime: "10:00",
        weeklyReport: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // No existing settings
      mockDb.limit.mockResolvedValueOnce([]);
      // Insert returns new settings
      mockDb.returning.mockResolvedValueOnce([newSettings]);

      const result = await updateNotificationSettings({
        userId: "user-new",
        urgentReviews: ["push"],
        newReviews: ["email"],
        dailyDigest: false,
        digestTime: "10:00",
        weeklyReport: false,
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual(newSettings);
      expect(mockDb.insert).toHaveBeenCalled();
    });

    it("should handle updating digestTime only", async () => {
      const existingSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      const updatedSettings = {
        ...existingSettings,
        digestTime: "09:30",
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([existingSettings]);
      mockDb.returning.mockResolvedValueOnce([updatedSettings]);

      const result = await updateNotificationSettings({
        userId: "user-123",
        digestTime: "09:30",
      });

      expect(result.success).toBe(true);
      expect(result.data?.digestTime).toBe("09:30");
    });

    it("should handle updating boolean flags correctly", async () => {
      const existingSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      const updatedSettings = {
        ...existingSettings,
        dailyDigest: false,
        weeklyReport: false,
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([existingSettings]);
      mockDb.returning.mockResolvedValueOnce([updatedSettings]);

      const result = await updateNotificationSettings({
        userId: "user-123",
        dailyDigest: false,
        weeklyReport: false,
      });

      expect(result.success).toBe(true);
      expect(result.data?.dailyDigest).toBe(false);
      expect(result.data?.weeklyReport).toBe(false);
    });

    it("should handle empty notification channels", async () => {
      const existingSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date("2024-01-01"),
        updatedAt: new Date("2024-01-01"),
      };

      const updatedSettings = {
        ...existingSettings,
        urgentReviews: [],
        newReviews: [],
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([existingSettings]);
      mockDb.returning.mockResolvedValueOnce([updatedSettings]);

      const result = await updateNotificationSettings({
        userId: "user-123",
        urgentReviews: [],
        newReviews: [],
      });

      expect(result.success).toBe(true);
      expect(result.data?.urgentReviews).toEqual([]);
      expect(result.data?.newReviews).toEqual([]);
    });

    it("should handle database errors during update", async () => {
      mockDb.limit.mockRejectedValueOnce(new Error("Update failed"));

      const result = await updateNotificationSettings({
        userId: "user-error",
        dailyDigest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Update failed");
    });
  });

  describe("shouldNotifyForReview", () => {
    it("should return urgent channels for 1-star review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 1);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["push", "email"]);
    });

    it("should return urgent channels for 2-star review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email", "in-app"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 2);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["push", "email", "in-app"]);
    });

    it("should return normal channels for 3-star review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 3);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["in-app"]);
    });

    it("should return normal channels for 4-star review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["email"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 4);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["email"]);
    });

    it("should return normal channels for 5-star review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["push"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 5);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["push"]);
    });

    it("should not notify when urgent channels are empty for negative review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: [],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 1);

      expect(result.shouldNotify).toBe(false);
      expect(result.channels).toEqual([]);
    });

    it("should not notify when normal channels are empty for positive review", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: [],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 5);

      expect(result.shouldNotify).toBe(false);
      expect(result.channels).toEqual([]);
    });

    it("should handle edge case rating of 0", async () => {
      const mockSettings = {
        id: "settings-123",
        userId: "user-123",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([mockSettings]);

      const result = await shouldNotifyForReview("user-123", 0);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["push", "email"]);
    });

    it("should handle settings fetch failure", async () => {
      mockDb.limit.mockRejectedValueOnce(new Error("DB error"));

      const result = await shouldNotifyForReview("user-error", 5);

      expect(result.shouldNotify).toBe(false);
      expect(result.channels).toEqual([]);
    });

    it("should handle missing settings gracefully", async () => {
      // getNotificationSettings will create default settings
      mockDb.limit.mockResolvedValueOnce([]);
      const defaultSettings = {
        id: "settings-new",
        userId: "user-new",
        urgentReviews: ["push", "email"],
        newReviews: ["in-app"],
        dailyDigest: true,
        digestTime: "08:00",
        weeklyReport: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      mockDb.returning.mockResolvedValueOnce([defaultSettings]);

      const result = await shouldNotifyForReview("user-new", 4);

      expect(result.shouldNotify).toBe(true);
      expect(result.channels).toEqual(["in-app"]);
    });
  });

  describe("getUsersForDailyDigest", () => {
    it("should return users with matching digest time", async () => {
      const mockUsers = [
        { userId: "user-1" },
        { userId: "user-2" },
        { userId: "user-3" },
      ];

      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockResolvedValueOnce(mockUsers);

      const result = await getUsersForDailyDigest("08:00");

      expect(result).toEqual(["user-1", "user-2", "user-3"]);
      expect(mockDb.select).toHaveBeenCalled();
      expect(mockDb.where).toHaveBeenCalled();
    });

    it("should return empty array when no users match", async () => {
      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockResolvedValueOnce([]);

      const result = await getUsersForDailyDigest("03:00");

      expect(result).toEqual([]);
    });

    it("should handle database errors gracefully", async () => {
      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockRejectedValueOnce(new Error("DB error"));

      const result = await getUsersForDailyDigest("08:00");

      expect(result).toEqual([]);
    });

    it("should handle different time formats", async () => {
      const mockUsers = [{ userId: "user-1" }];

      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockResolvedValueOnce(mockUsers);

      const result = await getUsersForDailyDigest("23:59");

      expect(result).toEqual(["user-1"]);
    });

    it("should handle midnight time", async () => {
      const mockUsers = [{ userId: "user-midnight" }];

      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockResolvedValueOnce(mockUsers);

      const result = await getUsersForDailyDigest("00:00");

      expect(result).toEqual(["user-midnight"]);
    });

    it("should handle large number of users", async () => {
      const mockUsers = Array.from({ length: 1000 }, (_, i) => ({
        userId: `user-${i}`,
      }));

      mockDb.select.mockReturnThis();
      mockDb.from.mockReturnThis();
      mockDb.where.mockResolvedValueOnce(mockUsers);

      const result = await getUsersForDailyDigest("09:00");

      expect(result).toHaveLength(1000);
      expect(result[0]).toBe("user-0");
      expect(result[999]).toBe("user-999");
    });
  });
});
