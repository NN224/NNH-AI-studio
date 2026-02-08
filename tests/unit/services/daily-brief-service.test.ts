/**
 * 🧪 Daily Brief Service Unit Tests - NNH AI Studio
 *
 * Tests the daily brief generation logic.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { generateDailyBrief } from "@/lib/services/daily-brief-service";
import { mockDb } from "../../setup";
import {
  reviewDrafts as _reviewDrafts,
  suggestedPosts as _suggestedPosts,
} from "@/lib/db/schema";

// Mock the AI module
const mockGenerateText = jest.fn<() => Promise<{ text: string }>>();
jest.mock("ai", () => ({
  generateText: mockGenerateText,
}));

// Mock drizzle-orm functions
jest.mock("drizzle-orm", () => ({
  eq: jest.fn(),
  and: jest.fn(),
  desc: jest.fn(),
  gte: jest.fn(),
}));

describe("Daily Brief Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset AI mock
    mockGenerateText.mockImplementation(async () => ({ text: "" }));
    // Reset mockDb chain
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.leftJoin.mockReturnThis();
    mockDb.where.mockReturnThis();
    mockDb.limit.mockResolvedValue([]);
    mockDb.orderBy.mockReturnThis();
    mockDb.insert.mockReturnThis();
    mockDb.values.mockReturnThis();
    mockDb.returning.mockResolvedValue([]);
  });

  describe("generateDailyBrief", () => {
    it("should return error when location not found", async () => {
      // Mock location query returns empty
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "non-existent" });

      // result.success should be false when location not found
      expect(result.success).toBe(false);
      // result.error should be 'Location not found'
      expect(result.error).toBe("Location not found");
      expect(mockDb.select).toHaveBeenCalled();
    });

    it("should return success with zero drafts when no unreplied reviews", async () => {
      // Mock location with DNA
      mockDb.limit.mockResolvedValueOnce([
        {
          id: "loc-123",
          locationName: "Test Location",
          dna: {
            voiceTone: "Professional",
            languageStyle: "Formal",
            useEmojis: false,
            keyServices: null,
          },
        },
      ]);
      // Mock unreplied reviews query returns empty
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      // result.success should be true after running createDailyBriefs
      expect(result.success).toBe(true);
      // result.data should contain expected draft/post/review counts
      expect(result.data).toEqual({
        draftsCreated: 0,
        draftsSkipped: 0,
        postsCreated: 0,
        totalReviews: 0,
      });
    });

    it("should skip draft when draft already exists", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "Existing",
        starRating: 4,
        comment: "Good",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      // Mock existing draft returns a draft
      mockDb.limit.mockResolvedValueOnce([{ id: "draft-1" }]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data?.draftsCreated).toBe(0);
      expect(result.data?.draftsSkipped).toBe(1);
      expect(result.data?.postsCreated).toBe(0);
      expect(result.data?.totalReviews).toBe(1);
    });

    it("should handle location without Business DNA", async () => {
      // Location without DNA should use defaults
      mockDb.limit.mockResolvedValueOnce([
        {
          id: "loc-456",
          locationName: "Location without DNA",
          dna: null, // No DNA
        },
      ]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-456" });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        draftsCreated: 0,
        draftsSkipped: 0,
        postsCreated: 0,
        totalReviews: 0,
      });
    });

    it("should handle database errors gracefully", async () => {
      mockDb.limit.mockRejectedValueOnce(new Error("Database error"));

      const result = await generateDailyBrief({ locationId: "loc-error" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Database error");
    });

    it("should handle multiple reviews", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReviews = [
        {
          id: "review-1",
          reviewerName: "Customer 1",
          starRating: 5,
          comment: "Great!",
          locationId: "loc-123",
          isReplied: false,
          reviewDate: new Date(),
        },
        {
          id: "review-2",
          reviewerName: "Customer 2",
          starRating: 4,
          comment: "Good!",
          locationId: "loc-123",
          isReplied: false,
          reviewDate: new Date(),
        },
      ];

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce(mockReviews);
      // Both reviews have no existing drafts
      mockDb.limit.mockResolvedValueOnce([]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data?.totalReviews).toBe(2);
      expect(result.data?.draftsSkipped).toBe(2); // Both skipped due to AI mock
    });

    it("should handle null reviewer name", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: null,
        starRating: 5,
        comment: "Great!",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data?.totalReviews).toBe(1);
    });

    it("should handle null comment", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "Customer",
        starRating: 5,
        comment: null,
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data?.totalReviews).toBe(1);
    });

    it("should handle null star rating", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "Customer",
        starRating: null,
        comment: "Good service",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data?.totalReviews).toBe(1);
    });

    it("should handle empty location name", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([]);

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        draftsCreated: 0,
        draftsSkipped: 0,
        postsCreated: 0,
        totalReviews: 0,
      });
    });
  });
});
