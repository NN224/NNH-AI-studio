// lib/utils/template-resolver.ts
/**
 * Enterprise Template Resolver
 *
 * Handles:
 * - Spintax Resolution: {option1|option2|option3} → randomly picks one
 * - Variable Substitution: {{variable_name}} → replaces with actual value
 * - Multi-lingual Support: Selects correct language variant
 * - AI-extracted Variables: {{staff_name}}, {{review_summary}}
 */

import type {
  TemplateContent,
  SupportedLanguage,
} from "@/lib/validations/review-templates";
import { getTimeGreeting } from "@/lib/validations/review-templates";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TYPES
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface TemplateVariables {
  // Core Variables
  reviewerName?: string;
  firstName?: string;
  businessName?: string;
  rating?: number;
  stars?: string;
  reviewSnippet?: string;
  timeGreeting?: string;

  // AI-Extracted Variables
  staffName?: string;
  reviewSummary?: string;

  // Custom Variables (extensible)
  [key: string]: string | number | undefined;
}

export interface ResolveOptions {
  language: SupportedLanguage;
  variables?: TemplateVariables;
  fallbackLanguage?: SupportedLanguage;
}

export interface ResolveResult {
  success: boolean;
  content: string;
  languageUsed: SupportedLanguage;
  variablesReplaced: string[];
  spintaxResolved: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SPINTAX PARSER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Resolve Spintax in a string
 *
 * Spintax Format: {option1|option2|option3}
 * Example: "{Thank you|Thanks|We appreciate}" → "Thanks"
 *
 * Supports nested Spintax:
 * "{Hello|Hi} {there|friend}" → "Hi friend"
 *
 * @param text Text containing Spintax patterns
 * @returns Text with Spintax resolved to random selections
 */
export function resolveSpintax(text: string): { text: string; count: number } {
  let count = 0;
  const spintaxPattern = /\{([^{}]+)\}/g;

  // Keep resolving until no more Spintax patterns (handles nesting)
  let result = text;
  let hasMatch = true;

  while (hasMatch) {
    hasMatch = false;
    result = result.replace(spintaxPattern, (_, options: string) => {
      hasMatch = true;
      count++;
      const choices = options.split("|").map((s: string) => s.trim());
      const randomIndex = Math.floor(Math.random() * choices.length);
      return choices[randomIndex];
    });
  }

  return { text: result, count };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// VARIABLE RESOLVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Variable Pattern: {{variable_name}}
 * Supports snake_case and lowercase variables
 */
const VARIABLE_PATTERN = /\{\{([a-zA-Z_]+)\}\}/g;

/**
 * Replace template variables with actual values
 *
 * @param text Template text with {{variable}} placeholders
 * @param variables Object containing variable values
 * @param language Language for time-based greetings
 * @returns Object with resolved text and list of replaced variables
 */
export function resolveVariables(
  text: string,
  variables: TemplateVariables,
  language: SupportedLanguage = "en",
): { text: string; replaced: string[] } {
  const replaced: string[] = [];

  // Prepare variables with computed values
  const computedVars: Record<string, string> = {};

  // Core variables
  if (variables.reviewerName !== undefined && variables.reviewerName !== "") {
    computedVars.reviewer_name = variables.reviewerName;
    computedVars.first_name =
      variables.firstName ?? variables.reviewerName.split(" ")[0];
  }
  if (variables.firstName !== undefined && variables.firstName !== "") {
    computedVars.first_name = variables.firstName;
  }
  if (variables.businessName !== undefined && variables.businessName !== "") {
    computedVars.business_name = variables.businessName;
  }
  if (variables.rating !== undefined) {
    computedVars.rating = String(variables.rating);
    computedVars.stars = variables.stars ?? "⭐".repeat(variables.rating);
  }
  if (variables.stars !== undefined && variables.stars !== "") {
    computedVars.stars = variables.stars;
  }
  if (variables.reviewSnippet !== undefined && variables.reviewSnippet !== "") {
    computedVars.review_snippet = variables.reviewSnippet;
  }

  // Time greeting (computed based on current time)
  computedVars.time_greeting =
    variables.timeGreeting ?? getTimeGreeting(language);

  // AI-extracted variables
  if (variables.staffName !== undefined && variables.staffName !== "") {
    computedVars.staff_name = variables.staffName;
  }
  if (variables.reviewSummary !== undefined && variables.reviewSummary !== "") {
    computedVars.review_summary = variables.reviewSummary;
  }

  // Add any custom variables
  for (const [key, value] of Object.entries(variables)) {
    if (value !== undefined && value !== "" && !(key in computedVars)) {
      computedVars[key.toLowerCase()] = String(value);
    }
  }

  // Replace variables in text
  const result = text.replace(VARIABLE_PATTERN, (match, varName: string) => {
    const normalizedVarName = varName.toLowerCase();
    const value = computedVars[normalizedVarName];
    if (value !== undefined) {
      replaced.push(`{{${normalizedVarName}}}`);
      return value;
    }
    // Keep original if no value found
    return match;
  });

  return { text: result, replaced };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LANGUAGE SELECTOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Select content for a specific language with fallback
 *
 * Priority:
 * 1. Requested language
 * 2. Fallback language (default: en)
 * 3. First available language
 *
 * @param content Multi-lingual template content
 * @param language Preferred language
 * @param fallbackLanguage Fallback language if preferred not available
 * @returns Selected language content array and which language was used
 */
export function selectLanguageContent(
  content: TemplateContent,
  language: SupportedLanguage,
  fallbackLanguage: SupportedLanguage = "en",
): { variants: string[]; languageUsed: SupportedLanguage } | null {
  // Try preferred language
  if (content[language] !== undefined && content[language].length > 0) {
    return { variants: content[language], languageUsed: language };
  }

  // Try fallback language
  if (
    fallbackLanguage !== language &&
    content[fallbackLanguage] !== undefined &&
    content[fallbackLanguage].length > 0
  ) {
    return {
      variants: content[fallbackLanguage],
      languageUsed: fallbackLanguage,
    };
  }

  // Try any available language
  const availableLanguages: SupportedLanguage[] = ["en", "ar", "ru"];
  for (const lang of availableLanguages) {
    if (content[lang] !== undefined && content[lang].length > 0) {
      return { variants: content[lang], languageUsed: lang };
    }
  }

  return null;
}

/**
 * Select a random variant from an array
 */
export function selectRandomVariant(variants: string[]): string {
  if (variants.length === 0) return "";
  const randomIndex = Math.floor(Math.random() * variants.length);
  return variants[randomIndex];
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// MAIN RESOLVER
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Full Template Resolution Pipeline
 *
 * Steps:
 * 1. Select language content (with fallback)
 * 2. Pick random variant from language array
 * 3. Resolve Spintax patterns {opt1|opt2}
 * 4. Replace variables {{var_name}}
 *
 * @param content Multi-lingual template content
 * @param options Resolution options
 * @returns Fully resolved template string
 */
export function resolveTemplate(
  content: TemplateContent,
  options: ResolveOptions,
): ResolveResult {
  const { language, variables = {}, fallbackLanguage = "en" } = options;

  // Step 1: Select language content
  const languageResult = selectLanguageContent(
    content,
    language,
    fallbackLanguage,
  );

  if (languageResult === null) {
    return {
      success: false,
      content: "",
      languageUsed: language,
      variablesReplaced: [],
      spintaxResolved: 0,
    };
  }

  // Step 2: Pick random variant
  const selectedVariant = selectRandomVariant(languageResult.variants);

  // Step 3: Resolve Spintax
  const spintaxResult = resolveSpintax(selectedVariant);

  // Step 4: Replace variables
  const variableResult = resolveVariables(
    spintaxResult.text,
    variables,
    languageResult.languageUsed,
  );

  return {
    success: true,
    content: variableResult.text,
    languageUsed: languageResult.languageUsed,
    variablesReplaced: variableResult.replaced,
    spintaxResolved: spintaxResult.count,
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// LANGUAGE DETECTION
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Detect language from text content
 *
 * Uses character-based detection:
 * - Arabic: \u0600-\u06FF
 * - Russian: \u0400-\u04FF (Cyrillic)
 * - English: a-zA-Z (Latin)
 *
 * @param text Text to analyze
 * @returns Detected language code
 */
export function detectLanguage(text: string): SupportedLanguage {
  if (!text || text.trim().length === 0) {
    return "en";
  }

  // Count characters by script
  const arabicChars = (text.match(/[\u0600-\u06FF]/g) ?? []).length;
  const russianChars = (text.match(/[\u0400-\u04FF]/g) ?? []).length;
  const latinChars = (text.match(/[a-zA-Z]/g) ?? []).length;

  const total = arabicChars + russianChars + latinChars;

  if (total === 0) {
    return "en"; // Default to English for non-alphabetic content
  }

  // Calculate ratios
  const arabicRatio = arabicChars / total;
  const russianRatio = russianChars / total;

  // Arabic threshold: 50% Arabic characters
  if (arabicRatio > 0.5) {
    return "ar";
  }

  // Russian threshold: 50% Cyrillic characters
  if (russianRatio > 0.5) {
    return "ru";
  }

  // Default to English
  return "en";
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// SENTIMENT DETECTION (Text-based)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

// Sentiment word lists for quick detection
const POSITIVE_WORDS_EN = [
  "excellent",
  "amazing",
  "great",
  "wonderful",
  "fantastic",
  "awesome",
  "love",
  "best",
  "perfect",
  "outstanding",
  "delicious",
  "recommend",
  "friendly",
  "helpful",
  "clean",
  "fresh",
  "beautiful",
  "incredible",
  "superb",
  "brilliant",
];

const NEGATIVE_WORDS_EN = [
  "terrible",
  "awful",
  "horrible",
  "worst",
  "disgusting",
  "rude",
  "slow",
  "dirty",
  "cold",
  "stale",
  "disappointed",
  "disappointing",
  "never",
  "waste",
  "overpriced",
  "bad",
  "poor",
  "avoid",
  "unprofessional",
  "inedible",
];

const POSITIVE_WORDS_AR = [
  "ممتاز",
  "رائع",
  "جميل",
  "أفضل",
  "لذيذ",
  "نظيف",
  "محترم",
  "أنصح",
  "شكرا",
  "مميز",
  "احترافي",
  "ودود",
  "سريع",
  "طازج",
  "رهيب",
];

const NEGATIVE_WORDS_AR = [
  "سيء",
  "مقرف",
  "بارد",
  "بطيء",
  "قذر",
  "غالي",
  "وقح",
  "أسوأ",
  "محبط",
  "خيبة",
  "لا أنصح",
  "ضعيف",
  "فاشل",
];

export type TextSentiment = "positive" | "negative" | "neutral";

/**
 * Quick sentiment detection from text
 *
 * Uses keyword matching for fast, rule-based detection.
 * For more accurate sentiment, use the AI-based analyzer.
 *
 * @param text Review text
 * @param starRating Optional star rating for bias
 * @returns Detected sentiment
 */
export function detectTextSentiment(
  text: string,
  starRating?: number,
): TextSentiment {
  if (!text || text.trim().length === 0) {
    // Fallback to rating-based sentiment
    if (starRating !== undefined) {
      if (starRating >= 4) return "positive";
      if (starRating <= 2) return "negative";
    }
    return "neutral";
  }

  const lowerText = text.toLowerCase();

  // Count sentiment words
  let positiveCount = 0;
  let negativeCount = 0;

  // Check English words
  for (const word of POSITIVE_WORDS_EN) {
    if (lowerText.includes(word)) positiveCount++;
  }
  for (const word of NEGATIVE_WORDS_EN) {
    if (lowerText.includes(word)) negativeCount++;
  }

  // Check Arabic words
  for (const word of POSITIVE_WORDS_AR) {
    if (text.includes(word)) positiveCount++;
  }
  for (const word of NEGATIVE_WORDS_AR) {
    if (text.includes(word)) negativeCount++;
  }

  // Include star rating influence
  if (starRating !== undefined) {
    if (starRating >= 4) positiveCount += 2;
    else if (starRating <= 2) negativeCount += 2;
  }

  // Determine sentiment
  if (positiveCount > negativeCount && positiveCount >= 2) {
    return "positive";
  }
  if (negativeCount > positiveCount && negativeCount >= 2) {
    return "negative";
  }

  // If very close or few signals, use rating as tiebreaker
  if (starRating !== undefined) {
    if (starRating >= 4) return "positive";
    if (starRating <= 2) return "negative";
  }

  return "neutral";
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// REVIEW SNIPPET EXTRACTOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Extract a meaningful snippet from review text
 *
 * Prioritizes the first sentence or 50 characters,
 * ending at word boundaries.
 *
 * @param text Full review text
 * @param maxLength Maximum snippet length (default: 50)
 * @returns Extracted snippet
 */
export function extractReviewSnippet(
  text: string,
  maxLength: number = 50,
): string {
  if (!text || text.trim().length === 0) {
    return "";
  }

  const cleanText = text.trim();

  // If short enough, return as is
  if (cleanText.length <= maxLength) {
    return cleanText;
  }

  // Try to end at sentence boundary
  const sentenceEnd = cleanText.slice(0, maxLength).search(/[.!?]/);
  if (sentenceEnd > 10) {
    return cleanText.slice(0, sentenceEnd + 1);
  }

  // End at word boundary
  const truncated = cleanText.slice(0, maxLength);
  const lastSpace = truncated.lastIndexOf(" ");

  if (lastSpace > 20) {
    return truncated.slice(0, lastSpace) + "...";
  }

  return truncated + "...";
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// STAFF NAME EXTRACTOR
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Extract staff names mentioned in review
 *
 * Looks for common patterns like:
 * - "thanks to Ahmed"
 * - "our waiter Sarah"
 * - "by the name of Mohammad"
 *
 * @param text Review text
 * @returns Array of extracted staff names (empty if none found)
 */
export function extractStaffNames(text: string): string[] {
  if (!text || text.trim().length === 0) {
    return [];
  }

  const names: string[] = [];

  // English patterns
  const englishPatterns = [
    /(?:thanks?\s+to|shoutout\s+to|kudos\s+to|served\s+by|helped\s+by|our\s+(?:waiter|server|host|hostess|manager|staff))\s+(\w+)/gi,
    /(\w+)\s+(?:was\s+(?:great|amazing|wonderful|excellent|fantastic|helpful|friendly|rude|terrible))/gi,
    /(?:named?|called)\s+(\w+)/gi,
  ];

  // Arabic patterns
  const arabicPatterns = [
    /(?:شكرا\s+ل|بفضل)\s*([\u0600-\u06FF]+)/g,
    /(?:النادل|الموظف|المدير)\s*([\u0600-\u06FF]+)/g,
  ];

  // Apply English patterns
  for (const pattern of englishPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const name = match[1].trim();
      // Filter out common non-name words
      if (
        name.length > 2 &&
        !["the", "was", "our", "and", "but"].includes(name.toLowerCase())
      ) {
        names.push(name);
      }
    }
  }

  // Apply Arabic patterns
  for (const pattern of arabicPatterns) {
    let match;
    while ((match = pattern.exec(text)) !== null) {
      const name = match[1].trim();
      if (name.length > 1) {
        names.push(name);
      }
    }
  }

  // Remove duplicates and return
  return [...new Set(names)];
}
