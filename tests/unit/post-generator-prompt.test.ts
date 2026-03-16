import { describe, expect, it } from "@jest/globals";
import {
  buildPostGeneratorSystemPrompt,
  buildPostGeneratorUserPrompt,
  buildImproveContentPrompt,
  cleanGeneratedPostContent,
  isGeneratedPostTooThin,
} from "@/lib/ai/prompts/post-generator";
import type { EnhancedBusinessDNA } from "@/lib/ai/prompts/context-builder";

const mockDna: EnhancedBusinessDNA = {
  voiceTone: "professional",
  languageStyle: "clear and confident",
  useEmojis: false,
  signature: null,
  businessType: "dental clinic",
  keyServices: ["Dental implants", "Teeth whitening"],
  keywords: ["dental clinic dubai marina", "teeth whitening dubai"],
  contactPhone: null,
  contactEmail: null,
  refundPolicy: null,
  bookingPolicy: null,
  neverMention: ["guaranteed results"],
  allowDiscountOffers: false,
  knowledgeBase: null,
  faq: [],
};

describe("post generator prompts", () => {
  it("requires fuller SEO-oriented post length and category accuracy", () => {
    const prompt = buildPostGeneratorSystemPrompt({
      businessName: "Marina Smile",
      category: "Dental clinic",
      city: "Dubai Marina",
      description: "A modern clinic for dental implants and whitening.",
      seoKeywords: ["dental clinic dubai marina"],
      dna: mockDna,
      topicType: "STANDARD",
      tone: "professional",
    });

    expect(prompt).toContain("Category accuracy is mandatory");
    expect(prompt).toContain("Target 450-900 characters");
    expect(prompt).toContain("Never go below 350 characters");
    expect(prompt).toContain(
      "SEO Keywords (weave naturally): dental clinic dubai marina",
    );
  });

  it("injects category, city, services, and SEO keywords into the user prompt", () => {
    const prompt = buildPostGeneratorUserPrompt({
      businessName: "Marina Smile",
      category: "Dental clinic",
      city: "Dubai Marina",
      description: "A modern clinic for dental implants and whitening.",
      seoKeywords: ["dental clinic dubai marina", "teeth whitening dubai"],
      dna: mockDna,
      topicType: "OFFER",
      tone: "promotional",
      offerDetails: "Coupon code: SMILE10 | Terms: New patients only",
    });

    expect(prompt).toContain("Primary Category: Dental clinic");
    expect(prompt).toContain("City/Area: Dubai Marina");
    expect(prompt).toContain("Key Services: Dental implants, Teeth whitening");
    expect(prompt).toContain(
      "Target SEO Keywords: dental clinic dubai marina, teeth whitening dubai",
    );
    expect(prompt).toContain("Coupon code: SMILE10");
    expect(prompt).toContain(
      "Make the post unmistakably relevant to this business category",
    );
  });

  it("forces Arabic output when the locale is Arabic", () => {
    const systemPrompt = buildPostGeneratorSystemPrompt({
      businessName: "Marina Smile",
      category: "Dental clinic",
      city: "Dubai Marina",
      description: "A modern clinic for dental implants and whitening.",
      seoKeywords: ["عيادة أسنان دبي مارينا"],
      dna: mockDna,
      topicType: "STANDARD",
      tone: "professional",
      locale: "ar",
    });

    const userPrompt = buildPostGeneratorUserPrompt({
      businessName: "Marina Smile",
      category: "Dental clinic",
      city: "Dubai Marina",
      description: "A modern clinic for dental implants and whitening.",
      seoKeywords: ["عيادة أسنان دبي مارينا"],
      dna: mockDna,
      topicType: "STANDARD",
      tone: "professional",
      locale: "ar",
    });

    expect(systemPrompt).toContain(
      "Write the final post entirely in natural Arabic",
    );
    expect(userPrompt).toContain("Write the post in natural Arabic.");
  });

  it("asks the improver to expand thin drafts into stronger local SEO posts", () => {
    const { system, user } = buildImproveContentPrompt(
      "Visit us today for a brighter smile.",
      "professional",
      mockDna,
      {
        businessName: "Marina Smile",
        category: "Dental clinic",
        city: "Dubai Marina",
        description: "A modern clinic for dental implants and whitening.",
        topicType: "STANDARD",
        seoKeywords: ["dental clinic dubai marina", "teeth whitening dubai"],
      },
    );

    expect(system).toContain("Expand thin drafts into a strong local SEO post");
    expect(system).toContain("minimum 350 characters");
    expect(user).toContain(
      "Target SEO Keywords: dental clinic dubai marina, teeth whitening dubai",
    );
    expect(user).toContain(
      "If the draft is too short, expand it into a fuller post",
    );
  });

  it("uses event-specific length guidance when improving event posts", () => {
    const { system, user } = buildImproveContentPrompt(
      "Join us this weekend.",
      "friendly",
      mockDna,
      {
        businessName: "Marina Smile",
        category: "Dental clinic",
        city: "Dubai Marina",
        topicType: "EVENT",
        locale: "en",
      },
    );

    expect(system).toContain("Target 350-650 characters");
    expect(system).toContain("maximum 750");
    expect(user).toContain("Keep the final post within 350-650 characters.");
  });

  it("cleans generated content and detects thin drafts", () => {
    expect(cleanGeneratedPostContent('"Post: Great service today!"')).toBe(
      "Great service today!",
    );
    expect(isGeneratedPostTooThin("Short update", "STANDARD")).toBe(true);
    expect(
      isGeneratedPostTooThin(
        "We are proud to welcome more families to our Dubai Marina dental clinic with modern dental implants, teeth whitening, and preventive care designed for busy schedules. Our team focuses on comfortable treatment plans, clear guidance, and lasting results so every visit feels easier and more confident. Book your consultation today and discover a dental clinic in Dubai Marina that puts precision and patient care first.",
        "STANDARD",
      ),
    ).toBe(false);
  });
});
