// lib/ai/prompts/post-generator.ts

import type { AITone, PostTopicType } from "@/lib/validations/post";
import type { EnhancedBusinessDNA } from "./context-builder";

/**
 * Post Generation Prompt Builder
 * Creates prompts for generating Google Business Profile posts
 */

// ============================================================================
// Types
// ============================================================================

export interface PostGenerationContext {
  // Business Info
  businessName: string;
  category: string | null;
  city?: string | null;
  description: string | null;
  seoKeywords?: string[];
  locale?: "en" | "ar";

  // Business DNA
  dna: EnhancedBusinessDNA | null;

  // Post Settings
  topicType: PostTopicType;
  tone: AITone;

  // Optional context
  existingContent?: string; // For "improve" mode
  eventTitle?: string;
  offerDetails?: string;
}

export interface PostImproveContext {
  businessName: string;
  category: string | null;
  city?: string | null;
  description?: string | null;
  topicType?: PostTopicType;
  seoKeywords?: string[];
  locale?: "en" | "ar";
}

// ============================================================================
// Tone Descriptions
// ============================================================================

const TONE_DESCRIPTIONS: Record<AITone, string> = {
  professional:
    "Professional and authoritative. Use formal language, focus on expertise and trust. Avoid slang or casual expressions.",
  friendly:
    "Warm and approachable. Use conversational language, be personable. Can use appropriate emojis sparingly.",
  urgent:
    "Create urgency and excitement. Use action words, time-sensitive language. Emphasize limited availability.",
  promotional:
    "Sales-focused and exciting. Highlight value, savings, and benefits. Use power words and calls-to-action.",
  casual:
    "Relaxed and informal. Like talking to a friend. Natural, easygoing language.",
};

// ============================================================================
// Topic Type Instructions
// ============================================================================

const TOPIC_INSTRUCTIONS: Record<PostTopicType, string> = {
  STANDARD: `This is a "What's New" update post.
- Share news, updates, or interesting content about the business
- Engage customers with valuable information
- Can include tips, announcements, or behind-the-scenes content`,

  EVENT: `This is an EVENT promotion post.
- Promote an upcoming event or gathering
- Create excitement and anticipation
- Include key details that make people want to attend
- Focus on the experience and benefits of attending`,

  OFFER: `This is a special OFFER/DEAL post.
- Promote a discount, deal, or special offer
- Emphasize the value and savings
- Create urgency (limited time/availability)
- Make the offer irresistible`,
};

const POST_LENGTH_GUIDANCE: Record<
  PostTopicType,
  { target: string; minimum: number; maximum: number }
> = {
  STANDARD: {
    target: "450-900 characters",
    minimum: 350,
    maximum: 1200,
  },
  EVENT: {
    target: "350-650 characters",
    minimum: 300,
    maximum: 750,
  },
  OFFER: {
    target: "450-900 characters",
    minimum: 350,
    maximum: 1200,
  },
};

export function cleanGeneratedPostContent(content: string): string {
  return content
    .trim()
    .replace(/^["']|["']$/g, "")
    .replace(/^Post:\s*/i, "")
    .trim();
}

export function isGeneratedPostTooThin(
  content: string,
  topicType: PostTopicType,
): boolean {
  return (
    cleanGeneratedPostContent(content).length <
    POST_LENGTH_GUIDANCE[topicType].minimum
  );
}

// ============================================================================
// System Prompt Builder
// ============================================================================

export function buildPostGeneratorSystemPrompt(
  context: PostGenerationContext,
): string {
  const { dna, tone, topicType, locale } = context;
  const lengthGuidance = POST_LENGTH_GUIDANCE[topicType];
  const languageInstruction =
    locale === "ar"
      ? "Write the final post entirely in natural Arabic unless a business name or trademark should remain in English."
      : "Write the final post in natural, polished English unless the provided details clearly require another language.";

  let systemPrompt = `You are an expert Google Business Profile copywriter who specializes in local SEO and conversion-focused posts.

Your task is to write category-accurate, locally relevant posts that help the business rank for the right services and convert searchers into customers.

## CRITICAL RULES:
1. Category accuracy is mandatory. The post must clearly fit the real business category, services, and description.
2. Write a substantial Google Business post, not a short caption.
3. Target ${lengthGuidance.target}. Never go below ${lengthGuidance.minimum} characters unless the provided details are extremely limited.
4. Never exceed ${lengthGuidance.maximum} characters.
5. Never use hashtags, @mentions, markdown, or bullet points.
6. Write in first person plural ("we", "our") representing the business.
7. Include a clear value proposition and a strong call-to-action.
8. Mention concrete services, products, treatments, offerings, or differentiators relevant to the category.
9. Use local SEO signals naturally: business name, category, city/area, and relevant search phrases when provided.
10. Do not invent unavailable specifics such as exact prices, dates, percentages, medical claims, or guarantees.
11. ${languageInstruction}

## TONE STYLE:
${TONE_DESCRIPTIONS[tone]}
`;

  // Add Business DNA context if available
  if (dna !== undefined && dna !== null) {
    systemPrompt += `
## BRAND VOICE GUIDELINES:
- Voice Tone: ${dna.voiceTone}
- Language Style: ${dna.languageStyle}
- Use Emojis: ${dna.useEmojis ? "Yes, but keep them minimal and relevant" : "No, avoid emojis"}
${(dna.signature ?? "").trim() !== "" ? `- Always end with signature: "${dna.signature}"` : ""}

## BUSINESS CONTEXT:
- Business Type: ${dna.businessType}
${dna.keyServices.length > 0 ? `- Key Services: ${dna.keyServices.join(", ")}` : ""}
${dna.keywords.length > 0 ? `- SEO Keywords (weave naturally): ${dna.keywords.join(", ")}` : ""}

## RESTRICTIONS:
${dna.neverMention.length > 0 ? `- NEVER mention: ${dna.neverMention.join(", ")}` : "- No specific restrictions"}
- Can mention discounts/offers: ${dna.allowDiscountOffers ? "Yes" : "No"}
`;
  }

  return systemPrompt;
}

// ============================================================================
// User Prompt Builder
// ============================================================================

export function buildPostGeneratorUserPrompt(
  context: PostGenerationContext,
): string {
  const {
    businessName,
    category,
    city,
    description,
    topicType,
    eventTitle,
    offerDetails,
    seoKeywords,
    dna,
    locale,
  } = context;
  const lengthGuidance = POST_LENGTH_GUIDANCE[topicType];
  const keyServices = dna?.keyServices ?? [];

  let userPrompt = `Write a Google Business Profile post for "${businessName}".

## BUSINESS SNAPSHOT:
- Primary Category: ${(category ?? "").trim() !== "" ? category : "Local business"}
- City/Area: ${(city ?? "").trim() !== "" ? city : "Not provided"}
${keyServices.length > 0 ? `- Key Services: ${keyServices.join(", ")}\n` : ""}${(description ?? "").trim() !== "" ? `- Business Description: ${description}\n` : ""}${(seoKeywords ?? []).length > 0 ? `- Target SEO Keywords: ${(seoKeywords ?? []).join(", ")}\n` : "- Target SEO Keywords: Use natural combinations of the business name, category, and local area.\n"}

## POST TYPE:
${TOPIC_INSTRUCTIONS[topicType]}
`;

  if (topicType === "EVENT" && (eventTitle ?? "").trim() !== "") {
    userPrompt += `
## EVENT DETAILS:
Event: ${eventTitle}
`;
  }

  if (topicType === "OFFER" && (offerDetails ?? "").trim() !== "") {
    userPrompt += `
## OFFER DETAILS:
${offerDetails}
`;
  }

  userPrompt += `
## WRITING GOALS:
1. Make the post unmistakably relevant to this business category.
2. Mention at least one concrete service, product, treatment, or business benefit tied to the category.
3. Open with a strong local-business sentence. Mention the business name${(city ?? "").trim() !== "" ? " and city/area" : ""} naturally in the opening if it fits.
4. Weave in 2-3 relevant SEO keywords naturally when available.
5. Add a strong call-to-action.
6. Do not sound generic, vague, or filler-heavy.
7. Do not invent missing facts, discounts, dates, or claims.
8. ${locale === "ar" ? "Write the post in natural Arabic." : "Write the post in natural English."}

## OUTPUT:
Write ONLY the post content. No explanations, no options, just the final post text.
Target ${lengthGuidance.target}. Never return fewer than ${lengthGuidance.minimum} characters. Hard maximum ${lengthGuidance.maximum} characters.`;

  return userPrompt;
}

// ============================================================================
// Improve Content Prompt
// ============================================================================

export function buildImproveContentPrompt(
  content: string,
  tone: AITone,
  dna: EnhancedBusinessDNA | null,
  context?: PostImproveContext,
): { system: string; user: string } {
  const topicType = context?.topicType ?? "STANDARD";
  const lengthGuidance = POST_LENGTH_GUIDANCE[topicType];
  const languageInstruction =
    context?.locale === "ar"
      ? "The final post must be written in natural Arabic."
      : "The final post must be written in natural English.";
  let system = `You are an expert copywriter improving Google Business Profile posts.

## YOUR TASK:
Enhance the given post while maintaining its core message.

## IMPROVEMENTS TO MAKE:
1. Make it more engaging and compelling
2. Improve clarity and flow
3. Add stronger call-to-action if missing
4. Expand thin drafts into a strong local SEO post when needed
5. Match the requested tone
6. Keep the post category-accurate and locally relevant

## TONE STYLE:
${TONE_DESCRIPTIONS[tone]}

## RULES:
- Keep the same general message
- No hashtags, @mentions, markdown, or bullet points
- Write in first person plural ("we", "our")
- Target ${lengthGuidance.target}; minimum ${lengthGuidance.minimum} characters, maximum ${lengthGuidance.maximum}
- ${languageInstruction}
`;

  if (dna !== undefined && dna !== null) {
    system += `
## BRAND VOICE:
- Tone: ${dna.voiceTone}
- Style: ${dna.languageStyle}
- Emojis: ${dna.useEmojis ? "Yes" : "No"}
${(dna.signature ?? "").trim() !== "" ? `- End with: "${dna.signature}"` : ""}
`;
  }

  const contextLines = [
    `Business Name: ${context?.businessName ?? "Not provided"}`,
    `Category: ${(context?.category ?? "").trim() !== "" ? context?.category : "Not provided"}`,
    `City/Area: ${(context?.city ?? "").trim() !== "" ? context?.city : "Not provided"}`,
    (context?.description ?? "").trim() !== ""
      ? `Business Description: ${context?.description}`
      : null,
    (context?.seoKeywords ?? []).length > 0
      ? `Target SEO Keywords: ${(context?.seoKeywords ?? []).join(", ")}`
      : null,
  ]
    .filter((line): line is string => line !== null)
    .join("\n");

  const user = `Improve this Google Business post:

${contextLines}

"${content}"

Requirements:
- Preserve the core meaning, but make it stronger and more specific.
- If the draft is too short, expand it into a fuller post with real local SEO substance.
- Make the post clearly match the business category and services.
- Mention the business name${(context?.city ?? "").trim() !== "" ? " and local area" : ""} naturally if helpful.
- Use 2-3 relevant SEO phrases naturally when available.
- Keep the final post within ${lengthGuidance.target}.
- ${languageInstruction}

Write ONLY the improved version. No explanations.`;

  return { system, user };
}
