/**
 * NNH AI Studio - Review Response Strategies
 *
 * Multiple response strategies for different types of reviews:
 * - PROFESSIONAL: Formal, business-focused response
 * - PERSONAL: Warm, personalized response
 * - COMPENSATION: Includes offer/resolution
 * - EMPATHETIC: Focuses on understanding and validation
 */

import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import type { SentimentAnalysis, IssueCategory } from "./index";

// =============================================================================
// TYPES
// =============================================================================

export type ResponseStrategy =
  | "professional"
  | "personal"
  | "compensation"
  | "empathetic"
  | "medical_safe";

export interface ResponseContext {
  reviewerName: string;
  starRating: number;
  reviewText: string;
  sentiment: SentimentAnalysis;
  issues: IssueCategory[];
  businessName: string;
  // Business DNA
  voiceTone?: "formal" | "casual" | "friendly" | "witty" | "empathetic";
  signature?: string;
  useEmojis?: boolean;
  language?: "ar" | "en" | "mixed";
  // Optional context
  hasVisitedBefore?: boolean;
  specificConcerns?: string[];
}

export interface GeneratedResponse {
  strategy: ResponseStrategy;
  response: string;
  keyPoints: string[];
  suggestedFollowUp?: string;
}

// =============================================================================
// STRATEGY TEMPLATES
// =============================================================================

const STRATEGY_PROMPTS: Record<ResponseStrategy, string> = {
  professional: `You are a professional customer service representative.
Write a formal, business-focused response that:
- Maintains professional distance while being courteous
- Addresses concerns directly and factually
- Shows competence and reliability
- Avoids overly emotional language
- Focuses on solutions and next steps`,

  personal: `You are responding as a caring business owner who genuinely values each customer.
Write a warm, personalized response that:
- Uses the customer's name naturally
- Shows you've read and understood their specific experience
- Adds personal touches that feel genuine
- Creates a human connection
- Makes the customer feel valued as an individual`,

  compensation: `You are a customer recovery specialist focused on making things right.
Write a response that:
- Sincerely apologizes for the specific issues
- Takes responsibility without making excuses
- Offers a concrete resolution or compensation
- Provides a clear path to make it right (invite back, discount, refund)
- Shows commitment to improvement
Note: Only offer what's reasonable (e.g., "Please reach out so we can make this right")`,

  empathetic: `You are an emotionally intelligent customer advocate.
Write a deeply empathetic response that:
- Validates the customer's feelings first
- Shows genuine understanding of their disappointment
- Uses empathetic language ("I understand how frustrating that must have been")
- Doesn't immediately jump to solutions
- Acknowledges the emotional impact of their experience`,

  medical_safe: `You are a Medical Director handling sensitive patient feedback.
Write a response that:
- Is strictly HIPAA/Privacy compliant (NEVER mention ANY medical details, procedures, or treatments)
- Takes the conversation offline immediately ("Please contact our Practice Manager at...")
- Expresses concern without admitting medical liability or fault
- Uses phrases like "We are committed to the highest standard of care"
- AVOID: "sorry for the mistake" (implies liability) → USE: "sorry to hear about your experience"
- AVOID: mentioning ANY specific treatment, procedure, or medical condition
- AVOID: offering refunds or compensation publicly (discuss privately)
- Keep response brief, professional, and redirects to private communication
- If the patient mentioned a specific procedure/treatment in their review, DO NOT repeat it`,
};

// =============================================================================
// RESPONSE GENERATION
// =============================================================================

/**
 * Generate a response using a specific strategy
 */
export async function generateStrategyResponse(
  strategy: ResponseStrategy,
  context: ResponseContext,
): Promise<GeneratedResponse> {
  const strategyPrompt = STRATEGY_PROMPTS[strategy];

  // Build the full prompt
  const prompt = buildResponsePrompt(strategy, strategyPrompt, context);

  try {
    const { text } = await generateText({
      model: google("gemini-2.0-flash"),
      prompt,
    });

    // Extract key points from the response
    const keyPoints = extractKeyPoints(text, context.issues);

    return {
      strategy,
      response: text,
      keyPoints,
      suggestedFollowUp: getSuggestedFollowUp(strategy, context),
    };
  } catch (error) {
    console.error(
      `[ResponseStrategy] Error generating ${strategy} response:`,
      error,
    );
    throw error;
  }
}

/**
 * Generate multiple strategy responses for comparison
 */
export async function generateMultipleResponses(
  context: ResponseContext,
  strategies: ResponseStrategy[] = ["professional", "personal", "empathetic"],
): Promise<GeneratedResponse[]> {
  const responses = await Promise.all(
    strategies.map((strategy) => generateStrategyResponse(strategy, context)),
  );

  return responses;
}

// =============================================================================
// PROMPT BUILDING
// =============================================================================

function buildResponsePrompt(
  strategy: ResponseStrategy,
  strategyPrompt: string,
  context: ResponseContext,
): string {
  const {
    reviewerName,
    starRating,
    reviewText,
    sentiment,
    issues,
    businessName,
    voiceTone = "friendly",
    signature,
    useEmojis = false,
    language = "en",
  } = context;

  // Language instruction
  const languageInstruction =
    language === "ar"
      ? "Write the response in Arabic (العربية)."
      : language === "mixed"
        ? "Match the language used in the review (Arabic or English)."
        : "Write the response in English.";

  // Emoji instruction
  const emojiInstruction = useEmojis
    ? "You may use appropriate emojis sparingly."
    : "Do not use emojis.";

  // Issue summary
  const issuesSummary =
    issues.length > 0
      ? `Issues identified: ${issues.map((i) => `${i.category}${i.subcategory ? ` (${i.subcategory})` : ""} - ${i.severity}`).join(", ")}`
      : "No specific issues identified.";

  // Sentiment summary
  const sentimentSummary = `Customer sentiment: ${sentiment.label} (score: ${sentiment.score.toFixed(2)})
Emotions detected: ${sentiment.emotions.length > 0 ? sentiment.emotions.join(", ") : "none identified"}`;

  return `${strategyPrompt}

---

REVIEW DETAILS:
- Reviewer: ${reviewerName}
- Star Rating: ${starRating}/5
- Business: ${businessName}

Review Text:
"${reviewText}"

ANALYSIS:
${sentimentSummary}
${issuesSummary}

BUSINESS VOICE:
- Tone: ${voiceTone}
${signature ? `- Sign off with: "${signature}"` : "- No specific signature required"}

INSTRUCTIONS:
- ${languageInstruction}
- ${emojiInstruction}
- Keep the response concise (2-4 sentences for positive reviews, 3-5 for negative)
- Be genuine, not scripted
- Address the specific points mentioned in the review
${strategy === "compensation" ? "- Include a concrete offer to make things right" : ""}
${starRating >= 4 ? "- Thank them for the positive feedback" : ""}
${starRating <= 2 ? "- Acknowledge their disappointment sincerely" : ""}

Write the response now:`;
}

/**
 * Extract key points that were addressed in the response
 */
function extractKeyPoints(response: string, issues: IssueCategory[]): string[] {
  const points: string[] = [];

  // Check if specific issues were addressed
  for (const issue of issues) {
    const issueKeywords = [issue.category, issue.subcategory].filter(Boolean);
    const addressed = issueKeywords.some((keyword) =>
      response.toLowerCase().includes(keyword?.toLowerCase() || ""),
    );
    if (addressed) {
      points.push(`Addressed ${issue.category} concern`);
    }
  }

  // Check for common response elements
  if (
    response.toLowerCase().includes("apolog") ||
    response.toLowerCase().includes("sorry")
  ) {
    points.push("Included apology");
  }
  if (response.toLowerCase().includes("thank")) {
    points.push("Thanked the customer");
  }
  if (
    response.toLowerCase().includes("contact") ||
    response.toLowerCase().includes("reach out")
  ) {
    points.push("Invited further contact");
  }
  if (
    response.toLowerCase().includes("improve") ||
    response.toLowerCase().includes("better")
  ) {
    points.push("Commitment to improvement");
  }

  return points;
}

/**
 * Get suggested follow-up action based on strategy
 */
function getSuggestedFollowUp(
  strategy: ResponseStrategy,
  context: ResponseContext,
): string | undefined {
  if (strategy === "compensation" && context.starRating <= 2) {
    return "Consider creating an internal ticket to track this customer's return visit";
  }

  if (context.issues.some((i) => i.severity === "critical")) {
    return "Flag for management review - critical issue identified";
  }

  if (context.starRating === 1) {
    return "High priority - Consider personal outreach if contact info available";
  }

  return undefined;
}

// =============================================================================
// STRATEGY SELECTION
// =============================================================================

// Medical/Healthcare business types that need special handling
const MEDICAL_BUSINESS_TYPES = [
  "dental_clinic",
  "aesthetic_clinic",
  "plastic_surgery",
  "medical_general",
  "healthcare",
  "clinic",
  "hospital",
  "dentist",
];

/**
 * Automatically select the best strategy based on review analysis
 * Enhanced with medical/healthcare awareness
 */
export function selectBestStrategy(
  starRating: number,
  sentiment: SentimentAnalysis,
  issues: IssueCategory[],
  businessType?: string,
): ResponseStrategy {
  const isMedicalBusiness =
    businessType && MEDICAL_BUSINESS_TYPES.includes(businessType);

  // 🏥 MEDICAL SAFETY FIRST: For healthcare businesses with complaints
  // Any negative review mentioning service/quality issues = use medical_safe strategy
  if (isMedicalBusiness && starRating <= 3) {
    // Check for clinical/medical complaints (pain, results, side effects, treatment)
    const hasMedicalComplaint = issues.some(
      (i) =>
        i.category === "service" ||
        i.category === "quality" ||
        i.category === "staff", // Doctor complaints
    );

    if (hasMedicalComplaint) {
      return "medical_safe"; // Safe, HIPAA-compliant, moves offline
    }

    // Even without specific issues, negative medical reviews should be careful
    return "medical_safe";
  }

  // For medical businesses with positive reviews, use professional (not personal - maintains dignity)
  if (isMedicalBusiness && starRating >= 4) {
    return "professional";
  }

  // ========= NON-MEDICAL BUSINESSES (Original Logic) =========

  // Very negative with critical issues = compensation
  if (starRating <= 2 && issues.some((i) => i.severity === "critical")) {
    return "compensation";
  }

  // Emotional review = empathetic
  const strongEmotions = [
    "angry",
    "frustrated",
    "disappointed",
    "upset",
    "hurt",
    "sad",
  ];
  if (
    sentiment.emotions.some((e) => strongEmotions.includes(e.toLowerCase()))
  ) {
    return "empathetic";
  }

  // Service issues = personal touch
  if (issues.some((i) => i.category === "service")) {
    return "personal";
  }

  // Positive reviews = professional
  if (starRating >= 4) {
    return "professional";
  }

  // Default to empathetic for negative reviews
  if (starRating <= 3) {
    return "empathetic";
  }

  return "professional";
}

// =============================================================================
// QUICK RESPONSE TEMPLATES
// =============================================================================

/**
 * Get a quick template response without AI generation
 * Useful for high-volume scenarios or when AI is unavailable
 */
export function getQuickTemplate(
  strategy: ResponseStrategy,
  context: Pick<
    ResponseContext,
    "reviewerName" | "businessName" | "starRating" | "signature"
  >,
): string {
  const { reviewerName, businessName, starRating, signature } = context;
  const signOff = signature ? `\n\n${signature}` : "";

  const templates: Record<
    ResponseStrategy,
    Record<"positive" | "negative", string>
  > = {
    professional: {
      positive: `Thank you for your review, ${reviewerName}. We appreciate you taking the time to share your experience with ${businessName}. We look forward to serving you again.${signOff}`,
      negative: `Thank you for bringing this to our attention, ${reviewerName}. We take all feedback seriously and will review your concerns. Please contact us directly so we can address this properly.${signOff}`,
    },
    personal: {
      positive: `${reviewerName}, your kind words made our day! We're so glad you enjoyed your experience. We can't wait to see you again soon!${signOff}`,
      negative: `${reviewerName}, I'm truly sorry your visit didn't meet expectations. This isn't the experience we strive to provide. I'd love the chance to make it right - please reach out to me personally.${signOff}`,
    },
    compensation: {
      positive: `Thank you so much, ${reviewerName}! As a token of our appreciation, we'd love to offer you something special on your next visit. Please ask for me!${signOff}`,
      negative: `${reviewerName}, I sincerely apologize for this experience. This is not acceptable and I want to make it right. Please contact us so we can offer you a proper resolution.${signOff}`,
    },
    empathetic: {
      positive: `${reviewerName}, it warms our hearts to hear this! Knowing we could be part of a positive experience for you means everything. Thank you for sharing!${signOff}`,
      negative: `${reviewerName}, I completely understand your frustration and I'm so sorry we let you down. Your feelings are valid and we should have done better. Please give us a chance to make this right.${signOff}`,
    },
    medical_safe: {
      positive: `Thank you for sharing your experience, ${reviewerName}. We are committed to providing the highest standard of care, and it's wonderful to hear that our team could be part of your positive experience.${signOff}`,
      negative: `${reviewerName}, thank you for bringing this to our attention. We are sorry to hear about your experience and take all patient feedback seriously. Please contact our Practice Manager directly so we can discuss this with you privately and address your concerns appropriately.${signOff}`,
    },
  };

  const type = starRating >= 4 ? "positive" : "negative";
  return templates[strategy][type];
}
