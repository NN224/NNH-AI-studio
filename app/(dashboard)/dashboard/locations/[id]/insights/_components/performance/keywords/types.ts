// app/(dashboard)/dashboard/locations/[id]/insights/_components/performance/keywords/types.ts
// Shared types for Search Keywords components

import type { ProcessedSearchKeyword } from "@/lib/google/types/performance";

/** Relevance tag types */
export type RelevanceTag = "relevant" | "location" | "irrelevant" | "competitor";

/** Filter options for keywords */
export type TagFilter =
  | "all"
  | "relevant"
  | "location"
  | "irrelevant"
  | "competitor"
  | "hidden";

/** Keyword item with contract for below-threshold Google data */
export type KeywordItem = ProcessedSearchKeyword & {
  isBelowThreshold?: boolean;
};

/** Keyword preferences for persistence */
export interface KeywordPreferences {
  /** Keywords hidden by the user */
  hiddenKeywords: Set<string>;
  /** User-overridden tags for keywords */
  tagOverrides: Map<string, RelevanceTag>;
}

/** Relevance counts breakdown */
export interface RelevanceCounts {
  relevant: number;
  location: number;
  irrelevant: number;
  competitor: number;
  unclassified: number;
  hidden: number;
}

/** Month selector option */
export interface MonthOption {
  year: number;
  month: number;
  label: string;
}
