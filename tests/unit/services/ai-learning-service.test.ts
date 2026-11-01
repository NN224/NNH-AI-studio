/**
 * 🧪 AI Learning Service Unit Tests - NNH AI Studio
 *
 * Full coverage tests for AI learning and pattern detection.
 * Tests Levenshtein distance, similarity, pattern detection, and preference learning.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { mockDb as _mockDb } from "../../setup";

// Mock AI memory module BEFORE import

// Explicit signatures: `jest.fn<any>()` resolves the mock's value type to `never`
// under some @jest/globals versions, which broke `tsc` in CI.
type AsyncMock = (...args: unknown[]) => Promise<unknown>;

const mockRecordMemory = jest.fn<AsyncMock>();

const mockGetMemoriesByType = jest.fn<AsyncMock>();

jest.mock("@/lib/ai/memory", () => ({
  recordMemory: mockRecordMemory,
  getMemoriesByType: mockGetMemoriesByType,
}));

// Mock logger to avoid console spam
jest.mock("@/lib/logger", () => ({
  logError: jest.fn(),
}));

// Import AFTER mocking
import {
  learnFromEdit,
  getLocationPreferences,
  applyUserPreferences,
} from "@/lib/services/ai-learning-service";

describe("AI Learning Service", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockRecordMemory.mockResolvedValue({ success: true });
    mockGetMemoriesByType.mockResolvedValue([]);
  });

  describe("learnFromEdit - Similarity Detection", () => {
    it("should detect identical strings as 100% similar", async () => {
      const original = "Thank you for your review!";
      const edited = "Thank you for your review!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.similarity).toBeGreaterThan(95);
      expect(result.data?.patternsDetected).toBe(0);
      expect(result.data?.preferencesUpdated).toBe(0);
    });

    it("should calculate similarity for small changes", async () => {
      const original = "Thank you for your review!";
      const edited = "Thanks for your review!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.similarity).toBeGreaterThan(80);
      expect(result.data?.similarity).toBeLessThan(100);
    });

    it("should calculate similarity for completely different strings", async () => {
      const original = "Thank you for your review!";
      const edited = "We appreciate your feedback greatly!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.similarity).toBeLessThan(50);
    });

    it("should handle empty strings", async () => {
      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: "",
        editedDraft: "",
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.similarity).toBe(100);
    });

    it("should handle one empty string", async () => {
      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: "Hello",
        editedDraft: "",
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.similarity).toBe(0);
    });
  });

  describe("learnFromEdit - Pattern Detection: Tone", () => {
    it("should detect casual to formal tone change", async () => {
      const original = "Thanks! Great job!";
      const edited =
        "We kindly appreciate your service. Please continue the excellent work.";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
    });
  });

  describe("learnFromEdit - Pattern Detection: Emojis", () => {
    it("should detect emoji removal preference", async () => {
      const original = "Thank you so much! 😊🎉";
      const edited = "Thank you so much!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should handle multiple emojis correctly", async () => {
      const original = "Great service! Thanks!";
      const edited = "Great service! ⭐👍 Thanks! 😊🎉";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
    });
  });

  describe("learnFromEdit - Pattern Detection: Length", () => {
    it("should detect preference for longer responses", async () => {
      const original = "Thanks!";
      const edited =
        "Thank you so much for taking the time to leave us a review. We really appreciate your feedback and look forward to serving you again soon!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should detect preference for shorter responses", async () => {
      const original =
        "Thank you so much for taking the time to leave us a review. We really appreciate your feedback and look forward to serving you again soon!";
      const edited = "Thanks for your review!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should not detect length pattern for minor changes", async () => {
      const original = "Thank you for your review!";
      const edited = "Thank you for the review!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      // Should not detect length pattern (less than 20% change)
      const lengthCalls = mockRecordMemory.mock.calls.filter(
        (call) =>
          call[2] && typeof call[2] === "string" && call[2].includes("length"),
      );
      expect(lengthCalls).toHaveLength(0);
    });
  });

  describe("learnFromEdit - Pattern Detection: Greeting", () => {
    it("should detect greeting style change from Hi to Hello", async () => {
      const original = "Hi John, thank you!";
      const edited = "Hello John, thank you!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should detect greeting style change to Dear", async () => {
      const original = "Hey there, thanks!";
      const edited = "Dear customer, thanks!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should handle case-insensitive greeting detection", async () => {
      const original = "hi there!";
      const edited = "HELLO there!";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
    });
  });

  describe("learnFromEdit - Pattern Detection: Signature", () => {
    it("should detect signature addition", async () => {
      const original = "Thank you for your review!";
      const edited = "Thank you for your review!\n\n- John, Manager";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      expect(result.data?.patternsDetected).toBeGreaterThan(0);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });

    it("should not detect signature if already present", async () => {
      const original = "Thank you!\n\n- John";
      const edited = "Thank you very much!\n\n- John";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      const signatureCalls = mockRecordMemory.mock.calls.filter(
        (call) =>
          call[2] &&
          typeof call[2] === "string" &&
          call[2].includes("signature"),
      );
      expect(signatureCalls).toHaveLength(0);
    });
  });

  describe("learnFromEdit - Multiple Patterns", () => {
    it("should detect multiple patterns in one edit", async () => {
      const original = "Hi! Thanks for your review.";
      const edited =
        "Hello there! Thank you so much for your detailed review. We sincerely appreciate it! 😊\n\n- John, Manager";

      mockRecordMemory.mockResolvedValue({ success: true });

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      expect(result.success).toBe(true);
      // Should detect: greeting change, emoji addition, length preference, signature
      expect(result.data?.patternsDetected).toBeGreaterThanOrEqual(3);
    });
  });

  describe("learnFromEdit - Error Handling", () => {
    it("should handle partial memory write failures", async () => {
      const original = "Hi! Thanks.";
      const edited = "Hello! Thanks so much! 😊";

      // First call succeeds, second fails
      mockRecordMemory
        .mockResolvedValueOnce({ success: true })
        .mockRejectedValueOnce(new Error("Failed"));

      const result = await learnFromEdit({
        locationId: "loc-123",
        originalDraft: original,
        editedDraft: edited,
        reviewId: "review-1",
      });

      // Should still succeed but with fewer preferences updated
      expect(result.success).toBe(true);
      expect(result.data?.preferencesUpdated).toBeGreaterThan(0);
    });
  });

  describe("getLocationPreferences", () => {
    it("should handle empty memories", async () => {
      mockGetMemoriesByType.mockResolvedValue([]);

      const result = await getLocationPreferences("loc-123");

      expect(result).toEqual([]);
    });

    it("should handle memory fetch errors", async () => {
      mockGetMemoriesByType.mockRejectedValue(new Error("DB error"));

      const result = await getLocationPreferences("loc-123");

      expect(result).toEqual([]);
    });
  });

  describe("applyUserPreferences", () => {
    it("should remove emojis when preference is no_emojis", () => {
      const draft = "Thank you! 😊 Great service! 👍";
      const preferences = [
        { type: "emoji", value: "no_emojis", confidence: 0.8 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).not.toContain("😊");
      expect(result).not.toContain("👍");
      expect(result).toContain("Thank you!");
      expect(result).toContain("Great service!");
    });

    it("should not modify draft for low confidence preferences", () => {
      const draft = "Thank you!";
      const preferences = [
        { type: "emoji", value: "no_emojis", confidence: 0.6 }, // Below 0.7 threshold
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toBe(draft);
    });

    it("should replace greeting", () => {
      const draft = "Hi there! Thank you!";
      const preferences = [
        { type: "greeting", value: "hello", confidence: 0.75 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toContain("Hello");
      expect(result).not.toContain("Hi there");
    });

    it("should add signature if not present", () => {
      const draft = "Thank you for your review!";
      const preferences = [
        { type: "signature", value: "John, Manager", confidence: 0.85 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toContain("\n- John, Manager");
    });

    it("should not add duplicate signature", () => {
      const draft = "Thank you!\n\n- John";
      const preferences = [
        { type: "signature", value: "John, Manager", confidence: 0.85 },
      ];

      const result = applyUserPreferences(draft, preferences);

      // Should not add another signature
      const signatureCount = (result.match(/\n-/g) || []).length;
      expect(signatureCount).toBe(1);
    });

    it("should apply multiple high-confidence preferences", () => {
      const draft = "Hi! Thank you! 😊";
      const preferences = [
        { type: "greeting", value: "hello", confidence: 0.8 },
        { type: "emoji", value: "no_emojis", confidence: 0.9 },
        { type: "signature", value: "Sarah", confidence: 0.85 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toContain("Hello");
      expect(result).not.toContain("😊");
      expect(result).toContain("- Sarah");
    });

    it("should handle empty preferences array", () => {
      const draft = "Thank you!";
      const preferences: Array<{
        type: string;
        value: string;
        confidence: number;
      }> = [];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toBe(draft);
    });

    it("should handle unsupported preference types", () => {
      const draft = "Thank you!";
      const preferences = [
        { type: "unknown_type", value: "something", confidence: 0.9 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toBe(draft);
    });

    it("should handle case-insensitive greeting replacement", () => {
      const draft = "HI there!";
      const preferences = [
        { type: "greeting", value: "hello", confidence: 0.8 },
      ];

      const result = applyUserPreferences(draft, preferences);

      expect(result).toContain("Hello");
    });
  });
});
