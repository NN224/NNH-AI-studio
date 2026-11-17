// scripts/demo-data/types.ts
// Shapes of the demo account's fictional venues (scripts/seed-demo-account.ts).
import type { LocationAttribute } from "@/lib/db/schema";

export type Stars = 1 | 2 | 3 | 4 | 5;
export type ReviewLang = "en" | "ar";

/** Sentence parts combined into varied reviews of one tone. */
export interface Fragments {
  openers: readonly string[];
  details: readonly string[];
  closers: readonly string[];
}

export interface LangPack {
  positive: Fragments;
  neutral: Fragments;
  negative: Fragments;
}

/** Owner reply templates; {name} is the reviewer's first name. */
export interface ReplyPack {
  positive: readonly string[];
  neutral: readonly string[];
  negative: readonly string[];
}

/** One of the newest reviews, written in full and left without a reply. */
export interface FeaturedReview {
  rating: Stars;
  text: string | null;
  lang: ReviewLang;
  daysAgo: number;
}

export interface ReviewFixtures {
  count: number;
  targetAverage: number;
  en: LangPack;
  ar: LangPack;
  featured: readonly FeaturedReview[];
  replies: { en: ReplyPack; ar: ReplyPack };
  /** Aspect keys the analyzer would name (service, music, ...). */
  aspects: readonly string[];
  /** Issue categories for 1-3 star reviews. */
  issues: readonly string[];
}

export interface PostFixture {
  daysAgo: number;
  topicType: "STANDARD" | "EVENT" | "OFFER";
  summary: string;
  /** actionType plus a path on the venue website (none for CALL). */
  cta?: {
    actionType: "BOOK" | "LEARN_MORE" | "CALL" | "ORDER" | "SIGN_UP";
    path?: string;
  };
  event?: {
    title: string;
    startOffsetDays: number;
    endOffsetDays: number;
    startTime?: string;
    endTime?: string;
  };
  offer?: { couponCode?: string; termsConditions: string };
  /** Gallery photo (1..6) shown with the post. */
  photo?: number;
}

export interface Category {
  id: string;
  displayName: string;
}

/** Google's regular hours: one period per open day. */
export interface HoursPeriod {
  openDay: string;
  openTime: { hours: number; minutes?: number };
  closeDay: string;
  closeTime: { hours: number; minutes?: number };
}

export interface VenueFixture {
  slug: string;
  name: string;
  primaryCategory: Category;
  additionalCategories: readonly Category[];
  addressLines: readonly string[];
  latitude: number;
  longitude: number;
  phone: string;
  website: string;
  description: string;
  hours: readonly HoursPeriod[];
  socials: Readonly<
    Record<"instagram" | "facebook" | "tiktok" | "whatsapp", string>
  >;
  /** Set attributes besides the social links (ids from lib/google/demo-attributes.ts). */
  attributes: readonly LocationAttribute[];
  /** Media categories of gallery photos 1..6. */
  galleryCategories: readonly string[];
  reviews: ReviewFixtures;
  posts: readonly PostFixture[];
  suggestion: string;
}
