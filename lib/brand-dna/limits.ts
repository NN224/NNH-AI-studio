export const BRAND_DNA_LIMITS = {
  signature: 250,
  knowledgeBase: 3000,
  refundPolicy: 500,
  bookingPolicy: 500,
  businessType: 80,
  keyServices: {
    maxItems: 20,
    maxItemLength: 60,
  },
  neverMention: {
    maxItems: 30,
    maxItemLength: 60,
  },
  contactEmail: 120,
  contactPhone: 30,
} as const;

export type BrandDnaLimits = typeof BRAND_DNA_LIMITS;
