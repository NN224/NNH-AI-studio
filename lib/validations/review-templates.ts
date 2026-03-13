// lib/validations/review-templates.ts
/**
 * Review Templates Validation Schemas
 *
 * Enterprise-grade Dynamic Templates Engine supporting:
 * - Spintax (random variant selection)
 * - Sentiment Routing (positive, negative, neutral)
 * - Multi-lingual content (en, ar, ru, etc.)
 */
import { z } from "zod";

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// ENUMS
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const targetSentiments = [
  "positive",
  "negative",
  "neutral",
  "all",
] as const;
export type TargetSentiment = (typeof targetSentiments)[number];

export const supportedLanguages = ["en", "ar", "ru"] as const;
export type SupportedLanguage = (typeof supportedLanguages)[number];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// TEMPLATE CONTENT SCHEMA (Multi-lingual Spintax)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * Single language variant array
 * Each string is a template variant that can contain variables like:
 * - {{reviewer_name}} - Full reviewer name
 * - {{first_name}} - First name only
 * - {{business_name}} - Business name
 * - {{rating}} - Numeric rating (1-5)
 * - {{stars}} - Star emojis based on rating
 * - {{review_snippet}} - First 50 chars of review
 * - {{time_greeting}} - Time-based greeting (Good morning, etc.)
 */
const languageVariantsSchema = z
  .array(
    z
      .string()
      .min(10, "Template variant must be at least 10 characters")
      .max(2000, "Template variant must not exceed 2000 characters"),
  )
  .min(1, "At least one template variant is required")
  .max(20, "Maximum 20 variants per language");

/**
 * Template Content Schema
 * Multi-lingual object with language codes as keys
 * At least one language (en or ar) is required
 */
export const templateContentSchema = z
  .object({
    en: languageVariantsSchema.optional(),
    ar: languageVariantsSchema.optional(),
    ru: languageVariantsSchema.optional(),
  })
  .refine(
    (data) => {
      // At least one language must have content
      return (
        (data.en !== undefined && data.en.length > 0) ||
        (data.ar !== undefined && data.ar.length > 0) ||
        (data.ru !== undefined && data.ru.length > 0)
      );
    },
    {
      message:
        "At least one language (en, ar, or ru) must have template content",
    },
  );

export type TemplateContent = z.infer<typeof templateContentSchema>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CREATE TEMPLATE SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const createReviewTemplateSchema = z
  .object({
    // Optional location scope (null = global template)
    locationId: z.string().uuid("Invalid location ID").optional(),

    // Metadata
    name: z
      .string()
      .min(1, "Template name is required")
      .max(100, "Template name must not exceed 100 characters"),
    description: z
      .string()
      .max(500, "Description must not exceed 500 characters")
      .optional(),

    // Targeting
    minRating: z.number().int().min(1).max(5).default(1),
    maxRating: z.number().int().min(1).max(5).default(5),
    targetSentiment: z.enum(targetSentiments).default("all"),

    // Content (multi-lingual Spintax)
    content: templateContentSchema,

    // Settings
    isDefault: z.boolean().default(false),
  })
  .refine((data) => data.minRating <= data.maxRating, {
    message: "Minimum rating cannot be greater than maximum rating",
    path: ["minRating"],
  });

export type CreateReviewTemplateInput = z.infer<
  typeof createReviewTemplateSchema
>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// UPDATE TEMPLATE SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const updateReviewTemplateSchema = z
  .object({
    templateId: z.string().uuid("Invalid template ID"),

    // Metadata (optional updates)
    name: z
      .string()
      .min(1)
      .max(100, "Template name must not exceed 100 characters")
      .optional(),
    description: z
      .string()
      .max(500, "Description must not exceed 500 characters")
      .optional()
      .nullable(),

    // Targeting
    minRating: z.number().int().min(1).max(5).optional(),
    maxRating: z.number().int().min(1).max(5).optional(),
    targetSentiment: z.enum(targetSentiments).optional(),

    // Content
    content: templateContentSchema.optional(),

    // Settings
    isDefault: z.boolean().optional(),
    isActive: z.boolean().optional(),
  })
  .refine(
    (data) => {
      // If both ratings are provided, validate range
      if (data.minRating !== undefined && data.maxRating !== undefined) {
        return data.minRating <= data.maxRating;
      }
      return true;
    },
    {
      message: "Minimum rating cannot be greater than maximum rating",
      path: ["minRating"],
    },
  );

export type UpdateReviewTemplateInput = z.infer<
  typeof updateReviewTemplateSchema
>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DELETE TEMPLATE SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const deleteReviewTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),
});

export type DeleteReviewTemplateInput = z.infer<
  typeof deleteReviewTemplateSchema
>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET TEMPLATES SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const getReviewTemplatesSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  rating: z.number().int().min(1).max(5).optional(),
  sentiment: z.enum(targetSentiments).optional(),
  activeOnly: z.boolean().default(true),
});

export type GetReviewTemplatesInput = z.infer<typeof getReviewTemplatesSchema>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// USE TEMPLATE SCHEMA
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const useReviewTemplateSchema = z.object({
  templateId: z.string().uuid("Invalid template ID"),

  // Language preference (defaults to 'en' if not specified)
  language: z.enum(supportedLanguages).default("en"),

  // Variable values for substitution
  reviewerName: z.string().optional(),
  businessName: z.string().optional(),
  rating: z.number().int().min(1).max(5).optional(),
  reviewSnippet: z.string().max(200).optional(),
});

export type UseReviewTemplateInput = z.infer<typeof useReviewTemplateSchema>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// GET SMART TEMPLATE SCHEMA (Auto-select based on review)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const getSmartTemplateSchema = z.object({
  locationId: z.string().uuid("Invalid location ID").optional(),
  rating: z.number().int().min(1).max(5),
  sentiment: z.enum(targetSentiments).optional(),
  language: z.enum(supportedLanguages).default("en"),

  // Review context for smarter selection
  reviewerName: z.string().optional(),
  businessName: z.string().optional(),
  reviewText: z.string().optional(),
});

export type GetSmartTemplateInput = z.infer<typeof getSmartTemplateSchema>;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HELPER: Determine sentiment from rating
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export function getSentimentFromRating(rating: number): TargetSentiment {
  if (rating >= 4) return "positive";
  if (rating <= 2) return "negative";
  return "neutral";
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// HELPER: Get time-based greeting
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export function getTimeGreeting(language: SupportedLanguage = "en"): string {
  const hour = new Date().getHours();

  const greetings: Record<SupportedLanguage, Record<string, string>> = {
    en: {
      morning: "Good morning",
      afternoon: "Good afternoon",
      evening: "Good evening",
    },
    ar: {
      morning: "صباح الخير",
      afternoon: "مساء الخير",
      evening: "مساء الخير",
    },
    ru: {
      morning: "Доброе утро",
      afternoon: "Добрый день",
      evening: "Добрый вечер",
    },
  };

  if (hour < 12) return greetings[language].morning;
  if (hour < 17) return greetings[language].afternoon;
  return greetings[language].evening;
}
