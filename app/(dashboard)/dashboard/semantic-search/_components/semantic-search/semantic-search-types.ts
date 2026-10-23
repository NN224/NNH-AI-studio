export type SearchType = "reviews" | "knowledge-base";

export interface SemanticSearchResult {
  id: string;
  text: string;
  similarityScore: number;
  rating?: number;
  reviewerName?: string;
  reviewDate?: string;
  question?: string;
  answer?: string;
  category?: string;
  usageCount?: number;
}

export interface EmbeddingStats {
  reviews?: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  knowledgeBase?: {
    total: number;
    withEmbeddings: number;
    withoutEmbeddings: number;
  };
  cache?: {
    total: number;
    expired: number;
    active: number;
  };
}
