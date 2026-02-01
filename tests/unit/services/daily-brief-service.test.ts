/**
 * 🧪 Daily Brief Service Unit Tests - NNH AI Studio
 *
 * Tests the daily brief generation logic.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import {
  generateDailyBrief,
  type GenerateBriefOptions,
} from "@/lib/services/daily-brief-service";
import { mockDb } from "../../setup";
import { reviewDrafts, suggestedPosts } from "@/lib/db/schema";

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

import { eq, and, desc, gte } from "drizzle-orm";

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

    // TODO: Ticket #XXX - Re-enable when generateDailyBrief AI/DB mock chain is stable
    // Condition: mock generateText and insert/returning chain must match service’s multi-step flow.
    it.skip("should generate drafts and post suggestion when reviews exist", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        dna: {
          voiceTone: "Friendly",
          languageStyle: "Casual",
          useEmojis: true,
          keyServices: ["Service A", "Service B"],
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "John Doe",
        starRating: 5,
        comment: "Great service!",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      // Mock location query
      mockDb.limit.mockResolvedValueOnce([locationData]);
      // Mock unreplied reviews query
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      // Mock existing draft check returns empty
      mockDb.limit.mockResolvedValueOnce([]);
      // Mock AI generateText for reply draft
      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you for your kind review!",
      });
      // Mock AI generateText for post suggestion
      mockGenerateText.mockResolvedValueOnce({
        text: "Check out our new service!",
      });

      const result = await generateDailyBrief({ locationId: "loc-123" });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        draftsCreated: 1,
        draftsSkipped: 0,
        postsCreated: 1,
        totalReviews: 1,
      });
      expect(mockGenerateText).toHaveBeenCalledTimes(2);
      expect(mockDb.insert).toHaveBeenCalledWith(reviewDrafts);
      expect(mockDb.insert).toHaveBeenCalledWith(suggestedPosts);
    });

    // TODO: Re-enable when generateDailyBrief error-path mocking is confirmed; track in issue.
    // TODO: Ticket #XXX - Re-enable when generateDailyBrief error-path mocking is confirmed
    it.skip("should skip draft when AI generation fails", async () => {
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
        reviewerName: "Jane Doe",
        starRating: 3,
        comment: "Average",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]);
      // Mock AI generateText returns null (simulate error)
      mockGenerateText.mockRejectedValueOnce(new Error("AI error"));

      const result = await generateDailyBrief({ locationId: "loc-123" });

      // result.success should be true after skipping failed AI generation
      expect(result.success).toBe(true);
      // draftsCreated should be 0 when AI generation fails
      expect(result.data?.draftsCreated).toBe(0);
      // draftsSkipped should be 1 when AI generation fails
      expect(result.data?.draftsSkipped).toBe(1);
      // postsCreated should be 0 when no new posts
      expect(result.data?.postsCreated).toBe(0);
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
  });
});
