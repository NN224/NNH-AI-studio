import { z } from "zod";
import { BRAND_DNA_LIMITS } from "@/lib/brand-dna/limits";

export const formSchema = z.object({
  // Voice Configuration
  voiceTone: z.enum(["formal", "casual", "friendly", "witty", "empathetic"]),
  languageStyle: z.enum(["modern", "traditional", "direct"]),
  useEmojis: z.boolean(),
  signature: z.string().max(BRAND_DNA_LIMITS.signature).optional(),

  // Knowledge Base / Business Context
  businessType: z
    .string()
    .min(2, "Business type is required")
    .max(BRAND_DNA_LIMITS.businessType),
  keyServices: z
    .array(z.string().max(BRAND_DNA_LIMITS.keyServices.maxItemLength))
    .max(BRAND_DNA_LIMITS.keyServices.maxItems),
  contactPhone: z.string().max(BRAND_DNA_LIMITS.contactPhone).optional(),
  contactEmail: z
    .string()
    .max(BRAND_DNA_LIMITS.contactEmail)
    .email()
    .optional()
    .or(z.literal("")),
  refundPolicy: z.string().max(BRAND_DNA_LIMITS.refundPolicy).optional(),
  bookingPolicy: z.string().max(BRAND_DNA_LIMITS.bookingPolicy).optional(),
  knowledgeBase: z.string().max(BRAND_DNA_LIMITS.knowledgeBase).optional(),

  // Rules and Restrictions
  neverMention: z
    .array(z.string().max(BRAND_DNA_LIMITS.neverMention.maxItemLength))
    .max(BRAND_DNA_LIMITS.neverMention.maxItems),
  allowDiscountOffers: z.boolean(),
});

export type FormValues = z.infer<typeof formSchema>;

export const FIELD_TO_TAB: Record<keyof FormValues, string> = {
  voiceTone: "voice",
  languageStyle: "voice",
  useEmojis: "voice",
  signature: "voice",

  businessType: "business",
  keyServices: "business",
  contactPhone: "business",
  contactEmail: "business",
  refundPolicy: "business",
  bookingPolicy: "business",
  knowledgeBase: "business",

  neverMention: "guardrails",
  allowDiscountOffers: "guardrails",
};

export interface KnowledgeEntry {
  id: string;
  question: string;
  answer: string;
  category: string | null;
  usageCount: number;
  confidenceScore: number;
  createdAt: Date;
  updatedAt: Date;
}
