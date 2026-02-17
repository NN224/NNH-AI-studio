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
  description: string | null;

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

// ============================================================================
// System Prompt Builder
// ============================================================================

export function buildPostGeneratorSystemPrompt(
  context: PostGenerationContext,
): string {
  const { dna, tone } = context;

  let systemPrompt = `You are an expert social media copywriter specializing in Google Business Profile posts.

Your task is to write engaging, effective posts that drive customer action.

## CRITICAL RULES:
1. Keep posts between 100-300 characters (ideal for Google Business)
2. Never use hashtags (Google Business doesn't support them)
3. Never use @mentions
4. Write in first person plural ("we", "our") representing the business
5. Include a clear value proposition
6. End with an implicit or explicit call-to-action

## TONE STYLE:
${TONE_DESCRIPTIONS[tone]}
`;

  // Add Business DNA context if available
  if (dna !== undefined && dna !== null) {
    systemPrompt += `
## BRAND VOICE GUIDELINES:
- Voice Tone: ${dna.voiceTone}
- Language Style: ${dna.languageStyle}
- Use Emojis: ${dna.useEmojis ? "Yes, use them naturally" : "No, avoid emojis"}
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
  const { businessName, category, topicType, eventTitle, offerDetails } =
    context;

  let userPrompt = `Write a Google Business Profile post for "${businessName}"${(category ?? "").trim() !== "" ? ` (${category})` : ""}.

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
## OUTPUT:
Write ONLY the post content. No explanations, no options, just the final post text.
Keep it between 100-300 characters for optimal engagement.`;

  return userPrompt;
}

// ============================================================================
// Improve Content Prompt
// ============================================================================

export function buildImproveContentPrompt(
  content: string,
  tone: AITone,
  dna: EnhancedBusinessDNA | null,
): { system: string; user: string } {
  let system = `You are an expert copywriter improving Google Business Profile posts.

## YOUR TASK:
Enhance the given post while maintaining its core message.

## IMPROVEMENTS TO MAKE:
1. Make it more engaging and compelling
2. Improve clarity and flow
3. Add stronger call-to-action if missing
4. Optimize length (100-300 characters ideal)
5. Match the requested tone

## TONE STYLE:
${TONE_DESCRIPTIONS[tone]}

## RULES:
- Keep the same general message
- No hashtags or @mentions
- Write in first person plural ("we", "our")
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

  const user = `Improve this Google Business post:

"${content}"

Write ONLY the improved version. No explanations.`;

  return { system, user };
}
