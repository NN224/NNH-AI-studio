// lib/types/insights.ts
// Shared types for Insights feature - used by both frontend and backend
// This ensures consistency between Zod schemas, React components, and hooks

/**
 * All valid period options for insights data
 * Used in both backend validation and frontend UI
 */
export const INSIGHTS_PERIODS = [
  "1d", // Yesterday
  "7d",
  "14d",
  "30d",
  "90d",
  "thisMonth",
  "lastMonth",
  "thisYear",
] as const;

/**
 * Period type derived from the constant array
 * Ensures type safety across the entire feature
 */
export type InsightsPeriod = (typeof INSIGHTS_PERIODS)[number];

/**
 * Periods currently exposed in the UI
 * Subset of INSIGHTS_PERIODS - can be expanded without breaking backend
 */
export const UI_VISIBLE_PERIODS: InsightsPeriod[] = [
  "1d",
  "7d",
  "14d",
  "30d",
  "90d",
];

/**
 * Valid sections in the insights page
 */
export const INSIGHTS_SECTIONS = [
  "performance",
  "rankings",
  "competitors",
] as const;

export type InsightsSection = (typeof INSIGHTS_SECTIONS)[number];
