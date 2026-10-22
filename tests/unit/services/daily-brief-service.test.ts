/**
 * 🧪 Daily Brief Service Unit Tests - NNH AI Studio
 *
 * Tests the single-source-of-truth daily brief generation logic:
 * - generateDailyBrief
 * - generateReplyDraft
 * - generatePostSuggestion
 * - sanitizeRatingClaims
 */

import { describe, it, expect, beforeEach } from "@jest/globals";
import {
  generateDailyBrief,
  generateReplyDraft,
  generatePostSuggestion,
  sanitizeRatingClaims,
} from "@/lib/services/daily-brief-service";
import { mockDb } from "../../setup";
import { trackAIUsage } from "@/lib/ai/track-usage";

// Mock the AI module
type GenerateTextResult = {
  text: string;
  usage?: { inputTokens: number; outputTokens: number };
};
const mockGenerateText = jest.fn(
  async (): Promise<GenerateTextResult> => ({ text: "" }),
);
// Deferred call: the mock factory is hoisted above this file's declarations.
jest.mock("ai", () => ({
  generateText: (...args: unknown[]) =>
    (mockGenerateText as unknown as (...a: unknown[]) => unknown)(...args),
}));

// Mock drizzle-orm functions
jest.mock("drizzle-orm", () => ({
  ...jest.requireActual<Record<string, unknown>>("drizzle-orm"),
  eq: jest.fn(),
  and: jest.fn(),
  desc: jest.fn(),
  gte: jest.fn(),
  ne: jest.fn(),
  inArray: jest.fn(),
  sql: jest.fn((strings: TemplateStringsArray) => strings.join("")),
}));

// Mock trackAIUsage
jest.mock("@/lib/ai/track-usage", () => ({
  trackAIUsage: jest.fn(async () => ({ totalTokens: 100, totalCost: 0.001 })),
}));

describe("Daily Brief Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Reset AI mock
    mockGenerateText.mockImplementation(async () => ({
      text: "",
      usage: { inputTokens: 10, outputTokens: 20 },
    }));
    // Reset mockDb chain
    mockDb.select.mockReturnThis();
    mockDb.from.mockReturnThis();
    mockDb.innerJoin.mockReturnThis();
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

      expect(result.success).toBe(false);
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

      expect(result.success).toBe(true);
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
      // Mock existing draft via inArray returns the reviewId
      mockDb.limit.mockResolvedValueOnce([{ reviewId: "review-1" }]);
      // Mock existing action query returns empty
      mockDb.limit.mockResolvedValueOnce([]);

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
          dna: null,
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
      expect(result.data?.draftsSkipped).toBe(2); // Both skipped due to AI mock returning empty text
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

    it("should respect maxDrafts limit when specified", async () => {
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
      mockDb.limit.mockResolvedValueOnce(mockReviews.slice(0, 1));
      mockDb.limit.mockResolvedValueOnce([]); // existing drafts
      mockDb.limit.mockResolvedValueOnce([]); // existing actions

      const result = await generateDailyBrief({
        locationId: "loc-123",
        maxDrafts: 1,
      });

      expect(result.success).toBe(true);
      expect(result.data?.totalReviews).toBe(1);
    });

    it("should skip review queries and drafting when maxDrafts is 0", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        profileId: "user-123",
        dna: null,
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      // Suggested posts check - pending post exists so postsCreated is 0
      mockDb.limit.mockResolvedValueOnce([{ id: "pending-1" }]);

      const result = await generateDailyBrief({
        locationId: "loc-123",
        maxDrafts: 0,
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        draftsCreated: 0,
        draftsSkipped: 0,
        postsCreated: 0,
        totalReviews: 0,
      });
    });

    it("should track AI usage with actionType reply per generated draft when countDraftsAsReplies is true", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        profileId: "user-free-1",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "Customer 1",
        starRating: 5,
        comment: "Excellent service!",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]); // no existing drafts
      mockDb.limit.mockResolvedValueOnce([]); // no existing actions
      mockDb.limit.mockResolvedValueOnce([{ id: "pending-post-1" }]);

      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you for the excellent feedback!",
        usage: { inputTokens: 40, outputTokens: 20 },
      });

      const result = await generateDailyBrief({
        locationId: "loc-123",
        userId: "user-free-1",
        maxDrafts: 3,
        countDraftsAsReplies: true,
      });

      expect(result.success).toBe(true);
      expect(result.data?.draftsCreated).toBe(1);

      // Verify trackAIUsage was called with actionType: "reply"
      expect(trackAIUsage).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-free-1",
          locationId: "loc-123",
          actionType: "reply",
          tokensInput: 40,
          tokensOutput: 20,
        }),
      );

      // Verify aggregated daily_brief usage was NOT tracked
      expect(trackAIUsage).not.toHaveBeenCalledWith(
        expect.objectContaining({
          actionType: "daily_brief",
        }),
      );
    });

    it("should track aggregated daily_brief AI usage when countDraftsAsReplies is false", async () => {
      const locationData = {
        id: "loc-123",
        locationName: "Test Location",
        profileId: "user-pro-1",
        dna: {
          voiceTone: "Professional",
          languageStyle: "Formal",
          useEmojis: false,
          keyServices: null,
        },
      };

      const mockReview = {
        id: "review-1",
        reviewerName: "Customer 1",
        starRating: 5,
        comment: "Great experience!",
        locationId: "loc-123",
        isReplied: false,
        reviewDate: new Date(),
      };

      mockDb.limit.mockResolvedValueOnce([locationData]);
      mockDb.limit.mockResolvedValueOnce([mockReview]);
      mockDb.limit.mockResolvedValueOnce([]); // no existing drafts
      mockDb.limit.mockResolvedValueOnce([]); // no existing actions
      mockDb.limit.mockResolvedValueOnce([{ id: "pending-post-1" }]);

      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you so much!",
        usage: { inputTokens: 50, outputTokens: 25 },
      });

      const result = await generateDailyBrief({
        locationId: "loc-123",
        userId: "user-pro-1",
        maxDrafts: 5,
        countDraftsAsReplies: false,
      });

      expect(result.success).toBe(true);
      expect(result.data?.draftsCreated).toBe(1);

      // Verify trackAIUsage was called with actionType: "daily_brief"
      expect(trackAIUsage).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-pro-1",
          locationId: "loc-123",
          actionType: "daily_brief",
          tokensInput: 50,
          tokensOutput: 25,
        }),
      );

      // Verify individual reply action was NOT tracked
      expect(trackAIUsage).not.toHaveBeenCalledWith(
        expect.objectContaining({
          actionType: "reply",
        }),
      );
    });

    it("should log the unrequested post suggestion as daily_brief, not the post quota", async () => {
      mockDb.limit.mockResolvedValueOnce([
        {
          id: "loc-123",
          locationName: "Test Location",
          profileId: "user-free-1",
          dna: {
            voiceTone: "Professional",
            languageStyle: "Formal",
            useEmojis: false,
            keyServices: null,
          },
        },
      ]);
      mockDb.limit.mockResolvedValueOnce([]); // no unreplied reviews

      mockGenerateText.mockResolvedValueOnce({
        text: "TYPE: STANDARD\nCONTENT: Fresh coffee every morning.\nIMAGE_PROMPT: Coffee cup",
        usage: { inputTokens: 70, outputTokens: 30 },
      });

      const result = await generateDailyBrief({
        locationId: "loc-123",
        userId: "user-free-1",
        countDraftsAsReplies: true,
      });

      expect(result.success).toBe(true);
      expect(result.data?.postsCreated).toBe(1);
      expect(trackAIUsage).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: "user-free-1",
          actionType: "daily_brief",
          tokensInput: 70,
          tokensOutput: 30,
          metadata: expect.objectContaining({ source: "daily_brief" }),
        }),
      );
      expect(trackAIUsage).not.toHaveBeenCalledWith(
        expect.objectContaining({ actionType: "post" }),
      );
    });
  });

  describe("generateReplyDraft", () => {
    it("should generate reply with high confidence for 5-star review", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you for the amazing 5-star review! We are delighted to serve you.",
        usage: { inputTokens: 50, outputTokens: 25 },
      });

      const result = await generateReplyDraft(
        {
          id: "rev-1",
          reviewerName: "Alice",
          starRating: 5,
          comment: "Loved the food and ambiance!",
        },
        {
          locationName: "Test Bistro",
          voiceTone: "friendly",
          languageStyle: "modern",
          useEmojis: true,
        },
      );

      expect(result).not.toBeNull();
      expect(result?.reply).toContain("Thank you");
      expect(result?.confidence).toBeCloseTo(0.88);
      expect(result?.usage?.inputTokens).toBe(50);
    });

    it("should lower confidence for 1-star reviews", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "We are deeply sorry for your experience. Please reach out to us directly so we can resolve this.",
        usage: { inputTokens: 50, outputTokens: 25 },
      });

      const result = await generateReplyDraft(
        {
          id: "rev-2",
          reviewerName: "Bob",
          starRating: 1,
          comment: "Service was slow.",
        },
        {
          locationName: "Test Bistro",
          voiceTone: "empathetic",
        },
      );

      expect(result).not.toBeNull();
      expect(result?.confidence).toBeCloseTo(0.65);
    });
  });

  describe("generatePostSuggestion", () => {
    it("should generate and sanitize post suggestion", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: `TYPE: STANDARD\nCONTENT: Visit Test Bistro in Downtown for the best coffee. Rated 4.9 stars by our community!\nIMAGE_PROMPT: Cozy cafe interior`,
        usage: { inputTokens: 100, outputTokens: 40 },
      });

      const result = await generatePostSuggestion({
        locationName: "Test Bistro",
        city: "Downtown",
        primaryCategory: "Cafe",
        description: "A cozy downtown cafe",
        averageRating: 4.2,
        totalReviewCount: 150,
        seoKeywords: ["best coffee"],
        recentPostTopics: [],
        dna: {
          voiceTone: "friendly",
          languageStyle: "modern",
          useEmojis: true,
          keyServices: ["Espresso"],
          businessType: "Cafe",
          knowledgeBase: null,
          neverMention: null,
        },
      });

      expect(result).not.toBeNull();
      expect(result?.topicType).toBe("STANDARD");
      // sanitizeRatingClaims should have corrected the 4.9 stars claim to 4.2 stars
      expect(result?.content).toContain("4.2 stars");
      expect(result?.imagePrompt).toBe("Cozy cafe interior");
      expect(result?.usage?.inputTokens).toBe(100);
    });
  });

  describe("sanitizeRatingClaims", () => {
    it("should replace hallucinated ratings with real rating", () => {
      const content = "Come check us out, we have a 4.9-star rating!";
      const sanitized = sanitizeRatingClaims(content, 4.3);
      expect(sanitized).toBe("Come check us out, we have a 4.3-star rating!");
    });

    it("should preserve accurate ratings", () => {
      const content = "Proudly maintaining our 4.5-star rating!";
      const sanitized = sanitizeRatingClaims(content, 4.5);
      expect(sanitized).toBe("Proudly maintaining our 4.5-star rating!");
    });
  });
});
