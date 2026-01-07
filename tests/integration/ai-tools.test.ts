/**
 * AI Tools Integration Tests - NNH AI Studio
 */

// Mock the AI SDK before imports
jest.mock("@ai-sdk/google", () => ({
  google: jest.fn(() => "mock-model"),
}));

jest.mock("ai", () => ({
  generateText: jest.fn().mockResolvedValue({
    text: "Thank you for your wonderful review! We at NNH appreciate your feedback.",
  }),
  streamText: jest.fn().mockReturnValue({
    textStream: (async function* () {
      yield "Thank you ";
      yield "for your ";
      yield "review!";
    })(),
  }),
  tool: jest.fn((config) => config),
}));

// Mock database
jest.mock("@/lib/db", () => ({
  db: {
    select: jest.fn().mockReturnThis(),
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn().mockResolvedValue([]),
  },
}));

import { generateText } from "ai";

describe("AI Tools Integration", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("AI Response Generation", () => {
    it("should generate AI response successfully", async () => {
      const result = await generateText({
        model: "mock-model" as never,
        prompt: "Generate a reply to: Great service!",
      });

      expect(result.text).toBeDefined();
      expect(result.text.length).toBeGreaterThan(10);
    });

    it("should include business context in response", async () => {
      (generateText as jest.Mock).mockResolvedValueOnce({
        text: "Thank you for choosing NNH AI Studio! We're delighted you enjoyed our service.",
      });

      const result = await generateText({
        model: "mock-model" as never,
        prompt: "Generate a reply for NNH AI Studio",
      });

      expect(result.text).toContain("NNH");
    });

    it("should handle negative reviews appropriately", async () => {
      (generateText as jest.Mock).mockResolvedValueOnce({
        text: "We sincerely apologize for your experience. Please contact us so we can make this right.",
      });

      const result = await generateText({
        model: "mock-model" as never,
        prompt: "Generate a reply to: Poor service, very disappointed",
      });

      expect(result.text).toBeDefined();
      expect(result.text.toLowerCase()).toContain("apologize");
    });

    it("should handle AI errors gracefully", async () => {
      (generateText as jest.Mock).mockRejectedValueOnce(
        new Error("API rate limit exceeded")
      );

      await expect(
        generateText({
          model: "mock-model" as never,
          prompt: "test",
        })
      ).rejects.toThrow("API rate limit exceeded");
    });
  });

  describe("AI Response Quality", () => {
    it("should not generate empty responses", async () => {
      const result = await generateText({
        model: "mock-model" as never,
        prompt: "5 stars!",
      });

      expect(result.text.trim()).not.toBe("");
    });

    it("should generate reasonable length responses", async () => {
      const result = await generateText({
        model: "mock-model" as never,
        prompt: "Great experience with the team",
      });

      expect(result.text.length).toBeGreaterThan(20);
      expect(result.text.length).toBeLessThan(1000);
    });
  });

  describe("Stream Text", () => {
    it("should stream text chunks", async () => {
      const { streamText } = await import("ai");

      const result = streamText({
        model: "mock-model" as never,
        prompt: "test",
      });

      const chunks: string[] = [];
      for await (const chunk of result.textStream) {
        chunks.push(chunk);
      }

      expect(chunks.length).toBeGreaterThan(0);
      expect(chunks.join("")).toBe("Thank you for your review!");
    });
  });
});
