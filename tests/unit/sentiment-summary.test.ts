import { describe, expect, it } from "@jest/globals";
import {
  calculateSentimentSummary,
  type ReviewSentimentRow,
} from "@/app/actions/analytics/shared/sentiment-summary";

describe("calculateSentimentSummary", () => {
  it("returns zero counts and nulls for empty rows", () => {
    const result = calculateSentimentSummary([]);

    expect(result).toEqual({
      totalReviews: 0,
      positiveCount: 0,
      neutralCount: 0,
      negativeCount: 0,
      avgSentiment: null,
      sentimentTrend: null,
    });
  });

  describe("classification logic", () => {
    it("uses sentimentAnalysis.label when present and valid", () => {
      const rows: ReviewSentimentRow[] = [
        {
          starRating: 1, // 1 star, but positive label
          reviewDate: new Date("2026-10-01"),
          sentimentAnalysis: { score: 0.8, label: "positive" },
        },
        {
          starRating: 5, // 5 stars, but negative label
          reviewDate: new Date("2026-10-02"),
          sentimentAnalysis: { score: -0.7, label: "negative" },
        },
        {
          starRating: 5, // 5 stars, but neutral label
          reviewDate: new Date("2026-10-03"),
          sentimentAnalysis: { score: 0.0, label: "neutral" },
        },
      ];

      const result = calculateSentimentSummary(rows);

      expect(result.totalReviews).toBe(3);
      expect(result.positiveCount).toBe(1);
      expect(result.negativeCount).toBe(1);
      expect(result.neutralCount).toBe(1);
    });

    it("handles case-insensitive and trimmed labels", () => {
      const rows: ReviewSentimentRow[] = [
        {
          starRating: 1,
          reviewDate: new Date("2026-10-01"),
          sentimentAnalysis: { score: 0.9, label: " POSITIVE " },
        },
        {
          starRating: 5,
          reviewDate: new Date("2026-10-02"),
          sentimentAnalysis: { score: -0.9, label: "Negative" },
        },
      ];

      const result = calculateSentimentSummary(rows);

      expect(result.positiveCount).toBe(1);
      expect(result.negativeCount).toBe(1);
    });

    it("falls back to starRating when sentimentAnalysis or label is missing", () => {
      const rows: ReviewSentimentRow[] = [
        { starRating: 5, reviewDate: new Date("2026-10-01") }, // positive
        { starRating: 4, reviewDate: new Date("2026-10-02") }, // positive
        { starRating: 3, reviewDate: new Date("2026-10-03") }, // neutral
        { starRating: 2, reviewDate: new Date("2026-10-04") }, // negative
        { starRating: 1, reviewDate: new Date("2026-10-05") }, // negative
        {
          starRating: 4,
          reviewDate: new Date("2026-10-06"),
          sentimentAnalysis: { score: null, label: null }, // positive fallback
        },
      ];

      const result = calculateSentimentSummary(rows);

      expect(result.totalReviews).toBe(6);
      expect(result.positiveCount).toBe(3);
      expect(result.neutralCount).toBe(1);
      expect(result.negativeCount).toBe(2);
    });
  });

  describe("avgSentiment", () => {
    it("calculates average score for reviews with score present", () => {
      const rows: ReviewSentimentRow[] = [
        {
          starRating: 5,
          reviewDate: new Date("2026-10-01"),
          sentimentAnalysis: { score: 0.8 },
        },
        {
          starRating: 4,
          reviewDate: new Date("2026-10-02"),
          sentimentAnalysis: { score: 0.4 },
        },
        {
          starRating: 1,
          reviewDate: new Date("2026-10-03"),
          sentimentAnalysis: { score: -0.6 },
        },
        {
          starRating: 3,
          reviewDate: new Date("2026-10-04"),
          sentimentAnalysis: null, // no score
        },
      ];

      const result = calculateSentimentSummary(rows);

      // (0.8 + 0.4 - 0.6) / 3 = 0.6 / 3 = 0.2
      expect(result.avgSentiment).toBe(0.2);
    });

    it("returns null if no review has a sentiment score", () => {
      const rows: ReviewSentimentRow[] = [
        { starRating: 5, reviewDate: new Date("2026-10-01") },
        {
          starRating: 4,
          reviewDate: new Date("2026-10-02"),
          sentimentAnalysis: { label: "positive" },
        },
      ];

      const result = calculateSentimentSummary(rows);
      expect(result.avgSentiment).toBeNull();
    });
  });

  describe("sentimentTrend", () => {
    const baseNow = new Date("2026-10-30T00:00:00.000Z");
    const daysBack = 30; // window: Oct 0 to Oct 30, midpoint: Oct 15

    it("returns null if either half has fewer than 3 reviews", () => {
      // 5 reviews total -> impossible to have >= 3 in both halves
      const rows: ReviewSentimentRow[] = [
        { starRating: 5, reviewDate: new Date("2026-10-05T00:00:00.000Z") },
        { starRating: 5, reviewDate: new Date("2026-10-06T00:00:00.000Z") },
        { starRating: 5, reviewDate: new Date("2026-10-07T00:00:00.000Z") },
        { starRating: 1, reviewDate: new Date("2026-10-20T00:00:00.000Z") },
        { starRating: 1, reviewDate: new Date("2026-10-21T00:00:00.000Z") },
      ];

      const result = calculateSentimentSummary(rows, {
        daysBack,
        now: baseNow,
      });

      expect(result.sentimentTrend).toBeNull();
    });

    it("returns null when one half has 4 reviews and the other has only 2", () => {
      const rows: ReviewSentimentRow[] = [
        // Older half (< Oct 15): 4 reviews
        { starRating: 4, reviewDate: new Date("2026-10-02T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-10-03T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-10-04T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-10-05T00:00:00.000Z") },
        // Newer half (>= Oct 15): 2 reviews
        { starRating: 5, reviewDate: new Date("2026-10-20T00:00:00.000Z") },
        { starRating: 5, reviewDate: new Date("2026-10-22T00:00:00.000Z") },
      ];

      const result = calculateSentimentSummary(rows, {
        daysBack,
        now: baseNow,
      });

      expect(result.sentimentTrend).toBeNull();
    });

    it("calculates trend as newer half avg star rating minus older half avg star rating", () => {
      const rows: ReviewSentimentRow[] = [
        // Older half (< Oct 15): 3 reviews with ratings [2, 3, 4] -> avg = 3.0
        { starRating: 2, reviewDate: new Date("2026-10-02T00:00:00.000Z") },
        { starRating: 3, reviewDate: new Date("2026-10-04T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-10-06T00:00:00.000Z") },
        // Newer half (>= Oct 15): 3 reviews with ratings [5, 5, 4] -> avg = 4.67
        { starRating: 5, reviewDate: new Date("2026-10-18T00:00:00.000Z") },
        { starRating: 5, reviewDate: new Date("2026-10-22T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-10-25T00:00:00.000Z") },
      ];

      const result = calculateSentimentSummary(rows, {
        daysBack,
        now: baseNow,
      });

      // 4.6667 - 3.0 = 1.67
      expect(result.sentimentTrend).toBe(1.67);
    });

    it("infers midpoint when explicit window options are omitted", () => {
      const rows: ReviewSentimentRow[] = [
        // Older half (days 1-3): ratings [2, 2, 2] -> avg = 2.0
        { starRating: 2, reviewDate: new Date("2026-01-01T00:00:00.000Z") },
        { starRating: 2, reviewDate: new Date("2026-01-02T00:00:00.000Z") },
        { starRating: 2, reviewDate: new Date("2026-01-03T00:00:00.000Z") },
        // Newer half (days 7-9): ratings [4, 4, 4] -> avg = 4.0
        { starRating: 4, reviewDate: new Date("2026-01-07T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-01-08T00:00:00.000Z") },
        { starRating: 4, reviewDate: new Date("2026-01-09T00:00:00.000Z") },
      ];

      const result = calculateSentimentSummary(rows);

      // 4.0 - 2.0 = 2.0
      expect(result.sentimentTrend).toBe(2.0);
    });
  });
});
