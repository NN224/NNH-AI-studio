import { describe, expect, it } from "@jest/globals";
import {
  mapTopicToContext,
  enforcePostCharLimit,
  calculateRemainingWrites,
  resolveTone,
  getLocationCity,
  HARD_RULE,
} from "@/lib/posts/post-ai-helpers";
import { sanitizeRatingClaims } from "@/lib/services/daily-brief-service";

describe("post-ai-helpers", () => {
  describe("mapTopicToContext", () => {
    it("maps event topic with note to EVENT topicType and eventTitle", () => {
      const result = mapTopicToContext("event", "Live Jazz Night this Friday");
      expect(result.topicType).toBe("EVENT");
      expect(result.eventTitle).toBe("Live Jazz Night this Friday");
      expect(result.noteInstruction).toContain("Live Jazz Night this Friday");
    });

    it("maps offer topic with note to OFFER topicType and offerDetails", () => {
      const result = mapTopicToContext("offer", "20% off all dinners");
      expect(result.topicType).toBe("OFFER");
      expect(result.offerDetails).toBe("20% off all dinners");
      expect(result.noteInstruction).toContain("20% off all dinners");
    });

    it("maps menu topic to STANDARD topicType with menu instruction", () => {
      const result = mapTopicToContext("menu", "Truffle pasta and tiramisu");
      expect(result.topicType).toBe("STANDARD");
      expect(result.noteInstruction).toContain("Truffle pasta and tiramisu");
    });

    it("maps update topic to STANDARD topicType", () => {
      const result = mapTopicToContext("update", "We are now open on Mondays");
      expect(result.topicType).toBe("STANDARD");
      expect(result.noteInstruction).toContain("We are now open on Mondays");
    });

    it("handles omitted or empty notes gracefully", () => {
      const eventResult = mapTopicToContext("event", "");
      expect(eventResult.topicType).toBe("EVENT");
      expect(eventResult.eventTitle).toBeUndefined();
      expect(eventResult.noteInstruction).toBeUndefined();

      const menuResult = mapTopicToContext("menu");
      expect(menuResult.topicType).toBe("STANDARD");
      expect(menuResult.noteInstruction).toContain("menu");
    });
  });

  describe("enforcePostCharLimit", () => {
    it("preserves content within 1500 characters", () => {
      const text = "Short post about our coffee.";
      expect(enforcePostCharLimit(text, 1500)).toBe(text);
    });

    it("truncates content exceeding 1500 characters", () => {
      const longText = "a".repeat(1600);
      const result = enforcePostCharLimit(longText, 1500);
      expect(result.length).toBeLessThanOrEqual(1500);
    });

    it("prefers cutting at sentence boundary when close to the limit", () => {
      const sentence1 = "A".repeat(1300) + ". ";
      const sentence2 = "B".repeat(150) + ". ";
      const sentence3 = "C".repeat(100);
      const fullText = sentence1 + sentence2 + sentence3; // 1552 chars
      const result = enforcePostCharLimit(fullText, 1500);
      expect(result.length).toBeLessThanOrEqual(1500);
      expect(result.endsWith(".")).toBe(true);
      expect(result).not.toContain("C");
    });
  });

  describe("calculateRemainingWrites", () => {
    it("decrements finite remaining quota by 1", () => {
      expect(calculateRemainingWrites(5)).toBe(4);
      expect(calculateRemainingWrites(1)).toBe(0);
      expect(calculateRemainingWrites(0)).toBe(0);
    });

    it("preserves Infinity for unlimited plans", () => {
      expect(calculateRemainingWrites(Infinity)).toBe(Infinity);
    });
  });

  describe("resolveTone", () => {
    it("resolves valid tones and defaults invalid to friendly", () => {
      expect(resolveTone("professional")).toBe("professional");
      expect(resolveTone("promotional")).toBe("promotional");
      expect(resolveTone("urgent")).toBe("urgent");
      expect(resolveTone("casual")).toBe("casual");
      expect(resolveTone("friendly")).toBe("friendly");
      expect(resolveTone("unknown_tone")).toBe("friendly");
      expect(resolveTone(null)).toBe("friendly");
    });
  });

  describe("getLocationCity", () => {
    it("extracts locality, city, or administrativeArea in order", () => {
      expect(getLocationCity({ locality: "Downtown", city: "Dubai" })).toBe(
        "Downtown",
      );
      expect(
        getLocationCity({
          locality: null,
          city: "Dubai",
          administrativeArea: "DXB",
        }),
      ).toBe("Dubai");
      expect(
        getLocationCity({
          locality: "",
          city: "",
          administrativeArea: "Sharjah",
        }),
      ).toBe("Sharjah");
      expect(getLocationCity(null)).toBeNull();
    });
  });

  describe("HARD_RULE and sanitizeRatingClaims", () => {
    it("contains the exact hard rule against hallucinating metrics", () => {
      expect(HARD_RULE).toContain(
        "Never state a star rating, review count, price, award or statistic other than the exact values provided",
      );
    });

    it("replaces fabricated star rating with real rating", () => {
      const hallucinated = "Join us at our 4.9-star clinic!";
      const realRating = 4.2;
      const sanitized = sanitizeRatingClaims(hallucinated, realRating);
      expect(sanitized).toBe("Join us at our 4.2-star clinic!");
    });
  });
});
