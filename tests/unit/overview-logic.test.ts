/**
 * 🧪 Overview Logic Unit Tests - NNH AI Studio
 *
 * Tests the pure logic functions used in the Overview tab.
 */

import { describe, it, expect } from "@jest/globals";
import { calculateReplyConfidence } from "@/lib/ai/reply-confidence";
import {
  calculateLearningStats,
  PREFERENCES_FOR_MASTERY,
} from "@/app/data/overview";

describe("Overview Tab Logic", () => {
  describe("calculateReplyConfidence", () => {
    it("should return base confidence for 3-star review with average length", () => {
      const confidence = calculateReplyConfidence(
        3,
        "This is a standard reply that is long enough to meet the criteria.",
      );
      // Base (0.7) + Good length (0.08) = 0.78
      expect(confidence).toBeCloseTo(0.78);
    });

    it("should increase confidence for 5-star reviews", () => {
      const confidence = calculateReplyConfidence(
        5,
        "This is a standard reply that is long enough to meet the criteria.",
      );
      // Base (0.7) + Positive (0.1) + Good length (0.08) = 0.88
      expect(confidence).toBeCloseTo(0.88);
    });

    it("should decrease confidence for 1-star reviews", () => {
      const confidence = calculateReplyConfidence(
        1,
        "This is a standard reply that is long enough to meet the criteria.",
      );
      // Base (0.7) - Negative (0.1) + Good length (0.08) = 0.68
      expect(confidence).toBeCloseTo(0.68);
    });

    it("should decrease confidence for very short replies", () => {
      const confidence = calculateReplyConfidence(5, "Thanks!");
      // Base (0.7) + Positive (0.1) - No length bonus = 0.8
      expect(confidence).toBeCloseTo(0.8);
    });

    it("should respect the lower bound of 0.65", () => {
      const confidence = calculateReplyConfidence(1, "Short");
      // Base (0.7) - Negative (0.1) = 0.6 -> Clamped to 0.65
      expect(confidence).toBe(0.65);
    });

    it("should respect the upper bound of 0.88", () => {
      const confidence = calculateReplyConfidence(
        5,
        "A very long reply that would normally get many bonuses " +
          "a".repeat(200),
      );
      // Even with extra bonuses, should be capped at 0.88
      expect(confidence).toBeLessThanOrEqual(0.88);
    });
  });

  describe("calculateLearningStats", () => {
    it("should calculate correct stats for empty memories", () => {
      const stats = calculateLearningStats([]);
      expect(stats).toEqual({
        totalPreferences: 0,
        totalEdits: 0,
        accuracyScore: 0,
        learningProgress: 0,
      });
    });

    it("should aggregate usage counts and average confidence", () => {
      const memories = [
        { confidence: 0.8, usageCount: 5 },
        { confidence: 0.6, usageCount: 10 },
      ];
      const stats = calculateLearningStats(memories);

      expect(stats.totalPreferences).toBe(2);
      expect(stats.totalEdits).toBe(15);
      expect(stats.accuracyScore).toBe(70); // (0.8 + 0.6) / 2 * 100 = 70
    });

    it("should calculate learning progress correctly", () => {
      // Create half of mastery preferences
      const memories = Array(Math.floor(PREFERENCES_FOR_MASTERY / 2)).fill({
        confidence: 0.9,
        usageCount: 1,
      });

      const stats = calculateLearningStats(memories);
      expect(stats.learningProgress).toBe(50);
    });

    it("should cap learning progress at 100", () => {
      const memories = Array(PREFERENCES_FOR_MASTERY + 10).fill({
        confidence: 0.9,
        usageCount: 1,
      });

      const stats = calculateLearningStats(memories);
      expect(stats.learningProgress).toBe(100);
    });

    it("should handle null values in memories gracefully", () => {
      const memories = [
        { confidence: null, usageCount: null },
        { confidence: 0.8, usageCount: 5 },
      ];

      const stats = calculateLearningStats(memories);
      expect(stats.totalPreferences).toBe(2);
      expect(stats.totalEdits).toBe(5);
      expect(stats.accuracyScore).toBe(40); // (0 + 0.8) / 2 * 100 = 40
    });
  });
});
