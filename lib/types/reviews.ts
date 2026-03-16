// lib/types/reviews.ts
// Shared types for review-related components

export interface SelectedReview {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string | null;
  isReplied: boolean;
  hasDraft: boolean;
}
