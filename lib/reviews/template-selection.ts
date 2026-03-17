import type { ReviewTemplate } from "@/lib/db/schema";
import {
  targetSentiments,
  type TargetSentiment,
} from "@/lib/validations/review-templates";

type TemplateSelectionCandidate = Pick<
  ReviewTemplate,
  | "name"
  | "locationId"
  | "minRating"
  | "maxRating"
  | "targetSentiment"
  | "isDefault"
  | "usageCount"
  | "updatedAt"
  | "createdAt"
>;

interface TemplateSelectionContext {
  locationId?: string | null;
  rating: number;
  sentiment: TargetSentiment;
}

function getLocationPriority(
  template: TemplateSelectionCandidate,
  locationId: string | null | undefined,
): number {
  if ((locationId ?? "") !== "" && template.locationId === locationId) {
    return 2;
  }

  if (template.locationId === null) {
    return 1;
  }

  return 0;
}

function getSentimentPriority(
  template: TemplateSelectionCandidate,
  sentiment: TargetSentiment,
): number {
  if (template.targetSentiment === sentiment) {
    return 2;
  }

  if (template.targetSentiment === "all") {
    return 1;
  }

  return 0;
}

function isExactRatingMatch(
  template: TemplateSelectionCandidate,
  rating: number,
): boolean {
  return template.minRating === rating && template.maxRating === rating;
}

function getRatingSpan(template: TemplateSelectionCandidate): number {
  return template.maxRating - template.minRating;
}

function getTimestampValue(value: Date | null): number {
  return value instanceof Date ? value.getTime() : 0;
}

export function getConflictingTemplateSentiments(
  sentiment: TargetSentiment,
): TargetSentiment[] {
  if (sentiment === "all") {
    return [...targetSentiments];
  }

  return [sentiment, "all"];
}

export function compareTemplatesForReview(
  left: TemplateSelectionCandidate,
  right: TemplateSelectionCandidate,
  context: TemplateSelectionContext,
): number {
  const locationDelta =
    getLocationPriority(right, context.locationId) -
    getLocationPriority(left, context.locationId);
  if (locationDelta !== 0) {
    return locationDelta;
  }

  const sentimentDelta =
    getSentimentPriority(right, context.sentiment) -
    getSentimentPriority(left, context.sentiment);
  if (sentimentDelta !== 0) {
    return sentimentDelta;
  }

  const exactRatingDelta =
    Number(isExactRatingMatch(right, context.rating)) -
    Number(isExactRatingMatch(left, context.rating));
  if (exactRatingDelta !== 0) {
    return exactRatingDelta;
  }

  const ratingSpanDelta = getRatingSpan(left) - getRatingSpan(right);
  if (ratingSpanDelta !== 0) {
    return ratingSpanDelta;
  }

  const defaultDelta = Number(right.isDefault) - Number(left.isDefault);
  if (defaultDelta !== 0) {
    return defaultDelta;
  }

  const usageDelta = right.usageCount - left.usageCount;
  if (usageDelta !== 0) {
    return usageDelta;
  }

  const updatedAtDelta =
    getTimestampValue(right.updatedAt) - getTimestampValue(left.updatedAt);
  if (updatedAtDelta !== 0) {
    return updatedAtDelta;
  }

  const createdAtDelta =
    getTimestampValue(right.createdAt) - getTimestampValue(left.createdAt);
  if (createdAtDelta !== 0) {
    return createdAtDelta;
  }

  return left.name.localeCompare(right.name);
}

export function sortTemplatesForReview<T extends TemplateSelectionCandidate>(
  templates: T[],
  context: TemplateSelectionContext,
): T[] {
  return [...templates].sort((left, right) =>
    compareTemplatesForReview(left, right, context),
  );
}
