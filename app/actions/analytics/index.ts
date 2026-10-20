/**
 * Analytics module - Barrel file
 * Re-exports only the analytics actions and types currently in use
 */

export type { SentimentSummary } from "./shared/types";
export { getSentimentSummaryAction } from "./advanced/sentiment";
