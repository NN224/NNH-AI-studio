// lib/validations/post.ts
import { z } from "zod";

// Post topic types matching Google's API
export const postTopicTypes = ["STANDARD", "EVENT", "OFFER"] as const;
export type PostTopicType = (typeof postTopicTypes)[number];

// CTA types supported by Google
export const ctaTypes = [
  "NONE",
  "BOOK",
  "ORDER",
  "BUY",
  "LEARN_MORE",
  "SIGN_UP",
  "CALL",
  "GET_OFFER",
] as const;
export type CTAType = (typeof ctaTypes)[number];

// AI tone options
export const aiTones = [
  "professional",
  "friendly",
  "urgent",
  "promotional",
  "casual",
] as const;
export type AITone = (typeof aiTones)[number];

// Schedule mode
export const scheduleModes = ["now", "scheduled"] as const;
export type ScheduleMode = (typeof scheduleModes)[number];

// Event schedule schema
const eventScheduleSchema = z.object({
  startDate: z.string().min(1, "Start date is required"),
  startTime: z.string().optional(),
  endDate: z.string().optional(),
  endTime: z.string().optional(),
});

// Offer schema
const offerSchema = z.object({
  couponCode: z.string().max(50, "Coupon code max 50 characters").optional(),
  redeemOnlineUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  termsConditions: z.string().max(1000, "Terms max 1000 characters").optional(),
});

// Main post form schema
export const createPostSchema = z
  .object({
    // Content
    topicType: z.enum(postTopicTypes),
    summary: z
      .string()
      .min(1, "Content is required")
      .max(1500, "Content max 1500 characters"),

    // Media
    mediaItems: z
      .array(
        z.object({
          url: z.string().url(),
          mediaFormat: z.enum(["PHOTO", "VIDEO"]),
          file: z.instanceof(File).optional(),
        }),
      )
      .max(10, "Maximum 10 media items")
      .optional()
      .default([]),

    // Call to Action
    ctaType: z.enum(ctaTypes).default("NONE"),
    ctaUrl: z.string().url("Invalid URL").optional().or(z.literal("")),

    // Event-specific (required when topicType is EVENT)
    eventTitle: z.string().max(80, "Event title max 80 characters").optional(),
    eventSchedule: eventScheduleSchema.optional(),

    // Offer-specific (optional when topicType is OFFER)
    offer: offerSchema.optional(),

    // Scheduling
    scheduleMode: z.enum(scheduleModes).default("now"),
    scheduledAt: z.string().optional(), // ISO datetime string
    timezone: z.string().default("Asia/Dubai"), // Location timezone

    // Template
    saveAsTemplate: z.boolean().default(false),
    templateName: z.string().max(100).optional(),

    // AI
    aiTone: z.enum(aiTones).optional(),
  })
  .superRefine((data, ctx) => {
    // Validate CTA URL when CTA is selected
    if (
      data.ctaType !== "NONE" &&
      data.ctaType !== "CALL" &&
      (data.ctaUrl === undefined ||
        data.ctaUrl === null ||
        data.ctaUrl.trim() === "")
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "URL is required for this action",
        path: ["ctaUrl"],
      });
    }

    // Validate Event fields when topicType is EVENT
    if (data.topicType === "EVENT") {
      if ((data.eventTitle ?? "").trim() === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Event title is required",
          path: ["eventTitle"],
        });
      }
      const startDate = data.eventSchedule?.startDate;
      if (startDate === undefined || startDate === null || startDate === "") {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Event start date is required",
          path: ["eventSchedule", "startDate"],
        });
      }
    }

    // Validate scheduled datetime when scheduling
    if (
      data.scheduleMode === "scheduled" &&
      (data.scheduledAt === undefined || data.scheduledAt === null)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Schedule date and time is required",
        path: ["scheduledAt"],
      });
    }

    // Validate template name when saving as template
    if (data.saveAsTemplate && (data.templateName ?? "").trim() === "") {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Template name is required",
        path: ["templateName"],
      });
    }
  });

export type CreatePostFormData = z.infer<typeof createPostSchema>;

// Template form schema (for saving/loading)
export const postTemplateSchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  description: z.string().max(500).optional(),
  icon: z.string().max(10).default("📝"),
  topicType: z.enum(postTopicTypes),
  summary: z.string().max(1500).optional(),
  ctaType: z.enum(ctaTypes).optional(),
  ctaUrl: z.string().url().optional().or(z.literal("")),
  eventTitle: z.string().max(80).optional(),
  eventDuration: z.number().min(15).max(10080).optional(), // 15 min to 7 days
  offerCouponCode: z.string().max(50).optional(),
  offerTerms: z.string().max(1000).optional(),
  offerRedeemUrl: z.string().url().optional().or(z.literal("")),
  aiTone: z.enum(aiTones).optional(),
});

export type PostTemplateFormData = z.infer<typeof postTemplateSchema>;

// Default values for form initialization
export const defaultPostFormValues: Partial<CreatePostFormData> = {
  topicType: "STANDARD",
  summary: "",
  mediaItems: [],
  ctaType: "NONE",
  ctaUrl: "",
  scheduleMode: "now",
  saveAsTemplate: false,
  timezone: "Asia/Dubai",
};

// Helper to get topic type label
export function getTopicTypeLabel(type: PostTopicType): string {
  const labels: Record<PostTopicType, string> = {
    STANDARD: "What's New",
    EVENT: "Event",
    OFFER: "Offer",
  };
  return labels[type];
}

// Helper to get CTA label
export function getCTALabel(type: CTAType): string {
  const labels: Record<CTAType, string> = {
    NONE: "No Button",
    BOOK: "Book",
    ORDER: "Order Online",
    BUY: "Buy",
    LEARN_MORE: "Learn More",
    SIGN_UP: "Sign Up",
    CALL: "Call Now",
    GET_OFFER: "Get Offer",
  };
  return labels[type];
}

// Helper to get AI tone label
export function getAIToneLabel(tone: AITone): string {
  const labels: Record<AITone, string> = {
    professional: "Professional",
    friendly: "Friendly",
    urgent: "Urgent",
    promotional: "Promotional",
    casual: "Casual",
  };
  return labels[tone];
}
