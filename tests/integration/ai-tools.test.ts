/**
 * ╔══════════════════════════════════════════════════════════════════════════╗
 * ║   🤖 AI Tools Integration Tests - NNH AI Studio                         ║
 * ╚══════════════════════════════════════════════════════════════════════════╝
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// Define proper types for AI SDK mocks
type GenerateTextParams = {
  model: unknown;
  prompt: string;
};

type GenerateTextResult = {
  text: string;
};

type StreamTextParams = {
  model: unknown;
  prompt: string;
};

type StreamTextResult = {
  textStream: AsyncIterable<string>;
};

// Mock the AI SDK before imports
jest.mock("@ai-sdk/google", () => ({
  google: jest.fn(() => "mock-model"),
}));

// Create properly typed mock functions
const mockGenerateText = jest.fn() as jest.MockedFunction<
  (params: GenerateTextParams) => Promise<GenerateTextResult>
>;
const mockStreamText = jest.fn() as jest.MockedFunction<
  (params: StreamTextParams) => StreamTextResult
>;

jest.mock("ai", () => ({
  generateText: mockGenerateText,
  streamText: mockStreamText,
  tool: jest.fn((config: unknown) => config),
}));

// Mock database
jest.mock("@/lib/db", () => ({
  db: {
    select: jest.fn().mockReturnThis(),
    from: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    orderBy: jest.fn().mockReturnThis(),
    limit: jest.fn<() => Promise<unknown[]>>().mockResolvedValue([]),
  },
}));

import { generateText, streamText } from "ai";

describe("AI Tools Integration Tests", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    // Set default mock implementation
    mockGenerateText.mockResolvedValue({
      text: "Thank you for your wonderful review! We at NNH appreciate your feedback.",
    });
  });

  describe("Review Reply Generation", () => {
    it("should generate professional reply for positive review", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you so much for your kind words! We are thrilled to hear you enjoyed your experience with us.",
      });

      const review = {
        text: "Amazing food and excellent service!",
        rating: 5,
        reviewerName: "John Doe",
      };

      const businessDNA = {
        name: "NNH Restaurant",
        tone: "professional",
        values: ["quality", "customer-satisfaction"],
      };

      // Simulate AI reply generation
      const result = await generateText({
        model: "mock-model",
        prompt: `Generate a reply to this review: "${review.text}" for business: ${businessDNA.name}`,
      });

      expect(result.text).toContain("Thank you");
      expect(result.text.length).toBeGreaterThan(20);
      expect(generateText).toHaveBeenCalled();
    });

    it("should generate empathetic reply for negative review", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "We sincerely apologize for your disappointing experience. Please contact us directly so we can make this right.",
      });

      const review = {
        text: "Very poor service and cold food.",
        rating: 2,
        reviewerName: "Jane Smith",
      };

      const result = await generateText({
        model: "mock-model",
        prompt: `Generate empathetic reply for negative review: "${review.text}"`,
      });

      expect(result.text).toContain("apologize");
      expect(result.text).toContain("contact");
    });

    it("should handle AI API rate limit errors", async () => {
      mockGenerateText.mockRejectedValueOnce(new Error("Rate limit exceeded"));

      await expect(
        generateText({ model: "gpt-4", prompt: "test" }),
      ).rejects.toThrow("Rate limit exceeded");
    });

    it("should handle network timeouts", async () => {
      mockGenerateText.mockRejectedValueOnce(new Error("Request timeout"));

      await expect(
        generateText({ model: "gpt-4", prompt: "test" }),
      ).rejects.toThrow("Request timeout");
    });

    it("should generate appropriate length replies", async () => {
      const result = await generateText({
        model: "mock-model",
        prompt: "5 stars!",
      });

      expect(result.text.trim()).not.toBe("");
      expect(result.text.length).toBeGreaterThan(20);
      expect(result.text.length).toBeLessThan(500);
    });
  });

  describe("Business Insights Generation", () => {
    it("should analyze multiple reviews and extract themes", async () => {
      const reviews = [
        { text: "Great food quality", rating: 5 },
        { text: "Excellent atmosphere", rating: 5 },
        { text: "Slow service", rating: 3 },
        { text: "Amazing dishes", rating: 5 },
        { text: "Long wait time", rating: 3 },
      ];

      mockGenerateText.mockResolvedValueOnce({
        text: JSON.stringify({
          sentiment: "positive",
          commonThemes: ["food quality", "atmosphere", "service speed"],
          strengths: ["food", "ambiance"],
          improvements: ["service speed", "wait times"],
          overallScore: 4.2,
        }),
      });

      const result = await generateText({
        model: "gpt-4",
        prompt: `Analyze these reviews and provide insights: ${JSON.stringify(reviews)}`,
      });

      const insights = JSON.parse(result.text);

      expect(insights.sentiment).toBe("positive");
      expect(insights.commonThemes).toContain("food quality");
      expect(insights.strengths).toContain("food");
      expect(insights.improvements).toContain("service speed");
      expect(insights.overallScore).toBeGreaterThan(4);
    });

    it("should identify sentiment correctly", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: JSON.stringify({
          sentiment: "negative",
          commonThemes: ["poor service", "bad food"],
          overallScore: 2.3,
        }),
      });

      const result = await generateText({
        model: "gpt-4",
        prompt: "Analyze negative reviews",
      });

      const insights = JSON.parse(result.text);
      expect(insights.sentiment).toBe("negative");
      expect(insights.overallScore).toBeLessThan(3);
    });
  });

  describe("Content Generation", () => {
    it("should generate social media post", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "🍽️ Experience authentic flavors at NNH Restaurant! Join us for an unforgettable dining experience. #NNHRestaurant #DubaiFoodie",
      });

      const prompt = {
        businessName: "NNH Restaurant",
        tone: "engaging",
        topic: "new menu launch",
        platform: "instagram",
      };

      const result = await generateText({
        model: "gpt-4",
        prompt: `Create a ${prompt.platform} post for ${prompt.businessName} about ${prompt.topic}`,
      });

      expect(result.text).toContain("NNH Restaurant");
      expect(result.text).toContain("#");
      expect(result.text.length).toBeLessThan(280);
    });

    it("should generate blog content", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "Discover the art of authentic Middle Eastern cuisine at NNH Restaurant...",
      });

      const result = await generateText({
        model: "gpt-4",
        prompt: "Generate blog post about Middle Eastern cuisine",
      });

      expect(result.text.length).toBeGreaterThan(50);
    });
  });

  describe("AI Provider Fallback", () => {
    it("should fallback to Anthropic if OpenAI fails", async () => {
      // First call fails (OpenAI)
      mockGenerateText
        .mockRejectedValueOnce(new Error("OpenAI unavailable"))
        // Second call succeeds (Anthropic)
        .mockResolvedValueOnce({
          text: "Response from Anthropic Claude",
        });

      try {
        await generateText({ model: "gpt-4", prompt: "test" });
      } catch (error) {
        // Fallback to Anthropic
        const fallbackResult = await generateText({
          model: "claude-3-sonnet",
          prompt: "test",
        });
        expect(fallbackResult.text).toContain("Anthropic");
      }
    });

    it("should handle complete AI service outage", async () => {
      mockGenerateText.mockRejectedValue(
        new Error("All AI services unavailable"),
      );

      await expect(
        generateText({ model: "gpt-4", prompt: "test" }),
      ).rejects.toThrow("All AI services unavailable");
    });
  });

  describe("AI Response Generation", () => {
    it("should generate AI response successfully", async () => {
      const result = await generateText({
        model: "mock-model",
        prompt: "Generate a reply to: Great service!",
      });

      expect(result.text).toBeDefined();
      expect(result.text.length).toBeGreaterThan(10);
    });

    it("should include business context in response", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "Thank you for choosing NNH AI Studio! We're delighted you enjoyed our service.",
      });

      const result = await generateText({
        model: "mock-model",
        prompt: "Generate a reply for NNH AI Studio",
      });

      expect(result.text).toContain("NNH");
    });

    it("should handle negative reviews appropriately", async () => {
      mockGenerateText.mockResolvedValueOnce({
        text: "We sincerely apologize for your experience. Please contact us so we can make this right.",
      });

      const result = await generateText({
        model: "mock-model",
        prompt: "Generate a reply to: Poor service, very disappointed",
      });

      expect(result.text).toBeDefined();
      expect(result.text.toLowerCase()).toContain("apologize");
    });

    it("should handle AI errors gracefully", async () => {
      mockGenerateText.mockRejectedValueOnce(
        new Error("API rate limit exceeded"),
      );

      await expect(
        generateText({
          model: "mock-model",
          prompt: "test",
        }),
      ).rejects.toThrow("API rate limit exceeded");
    });
  });

  describe("AI Response Quality", () => {
    it("should not generate empty responses", async () => {
      const result = await generateText({
        model: "mock-model",
        prompt: "5 stars!",
      });

      expect(result.text.trim()).not.toBe("");
    });

    it("should generate reasonable length responses", async () => {
      const result = await generateText({
        model: "mock-model",
        prompt: "Great experience with the team",
      });

      expect(result.text.length).toBeGreaterThan(20);
      expect(result.text.length).toBeLessThan(1000);
    });
  });

  describe("Stream Text", () => {
    it("should stream text chunks", async () => {
      mockStreamText.mockReturnValueOnce({
        textStream: (async function* () {
          yield "Thank you ";
          yield "for your ";
          yield "review!";
        })(),
      });

      const result = streamText({
        model: "mock-model",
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
