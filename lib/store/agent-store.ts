// lib/store/agent-store.ts
import { create } from "zustand";

/**
 * Page Context Types
 * Defines the different page types the AI assistant can understand
 */
export type PageType =
  | "reviews"
  | "rankings"
  | "locations"
  | "posts"
  | "general";

/**
 * Selected Review for AI mention
 */
export interface SelectedReview {
  id: string;
  reviewerName: string;
  starRating: number;
  comment: string | null;
  isReplied: boolean;
}

/**
 * Review Context Data
 * Used when the user is viewing the reviews page
 */
export interface ReviewsContextData {
  reviews: Array<{
    id: string;
    reviewerName: string;
    starRating: number;
    comment: string | null;
    isReplied: boolean;
    reviewDate: Date;
  }>;
  selectedReviews?: SelectedReview[];
  filters?: {
    starRating?: number;
    isReplied?: boolean;
  };
}

/**
 * Rankings Context Data
 * Used when the user is viewing the rankings page
 */
export interface RankingsContextData {
  keywords: Array<{
    keyword: string;
    currentRank: number | null;
    previousRank: number | null;
    trend: "up" | "down" | "stable" | "new";
  }>;
  locationName?: string;
}

/**
 * Locations Context Data
 * Used when the user is viewing locations
 */
export interface LocationsContextData {
  locations: Array<{
    id: string;
    locationName: string;
    averageRating: string | null;
    totalReviewCount: number | null;
  }>;
  selectedLocationId?: string;
}

/**
 * Posts Context Data
 * Used when the user is viewing posts
 */
export interface PostsContextData {
  posts: Array<{
    id: string;
    content: string;
    state: string;
    publishedAt: Date | null;
  }>;
}

/**
 * Page Context
 * Contains information about the current page the user is viewing
 */
export interface PageContext {
  pageType: PageType;
  data?:
    | ReviewsContextData
    | RankingsContextData
    | LocationsContextData
    | PostsContextData
    | null;
  suggestedActions: string[];
}

/**
 * Stored Message Format (simplified for persistence)
 */
export interface StoredMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: string;
}

/**
 * Agent Store State
 */
interface AgentStore {
  isOpen: boolean;
  context: PageContext;
  selectedReviews: SelectedReview[];
  pendingPrompt: string | null; // Auto-send this prompt when agent opens
  // Per-tab message storage: key is "locationId_tabName"
  tabMessages: Record<string, StoredMessage[]>;
  toggle: () => void;
  open: () => void;
  close: () => void;
  setContext: (ctx: PageContext) => void;
  updateSuggestedActions: (actions: string[]) => void;
  // Review selection methods
  selectReview: (review: SelectedReview) => void;
  deselectReview: (reviewId: string) => void;
  toggleReviewSelection: (review: SelectedReview) => void;
  clearSelectedReviews: () => void;
  isReviewSelected: (reviewId: string) => boolean;
  // Prompt methods
  setPendingPrompt: (prompt: string | null) => void;
  consumePendingPrompt: () => string | null;
  // Tab messages methods
  getTabMessages: (locationId: string, tabName: string) => StoredMessage[];
  setTabMessages: (
    locationId: string,
    tabName: string,
    messages: StoredMessage[],
  ) => void;
  clearTabMessages: (locationId: string, tabName: string) => void;
}

/**
 * Default Context
 */
const defaultContext: PageContext = {
  pageType: "general",
  data: null,
  suggestedActions: [
    "Show me my business overview",
    "What are my recent reviews?",
    "Help me improve my SEO",
  ],
};

/**
 * Global Agent Store
 *
 * This store manages the state of the AI Co-Pilot sidebar across the entire dashboard.
 * It tracks:
 * - Whether the sidebar is open or closed
 * - The current page context (what page the user is viewing)
 * - Suggested actions based on the current context
 *
 * Usage:
 * ```tsx
 * const { isOpen, toggle, setContext } = useAgentStore();
 *
 * // Open the sidebar
 * toggle();
 *
 * // Set context when user navigates to reviews page
 * setContext({
 *   pageType: 'reviews',
 *   data: { reviews: [...] },
 *   suggestedActions: ['Reply to negative reviews', 'Analyze sentiment']
 * });
 * ```
 */
export const useAgentStore = create<AgentStore>((set, get) => ({
  isOpen: false,
  context: defaultContext,
  selectedReviews: [],
  pendingPrompt: null,
  tabMessages: {},

  toggle: () => set((state) => ({ isOpen: !state.isOpen })),

  open: () => set({ isOpen: true }),

  close: () => set({ isOpen: false }),

  setContext: (ctx: PageContext) => set({ context: ctx }),

  updateSuggestedActions: (actions: string[]) =>
    set((state) => ({
      context: {
        ...state.context,
        suggestedActions: actions,
      },
    })),

  // Review selection methods
  selectReview: (review: SelectedReview) =>
    set((state) => {
      if (state.selectedReviews.some((r) => r.id === review.id)) {
        return state; // Already selected
      }
      return { selectedReviews: [...state.selectedReviews, review] };
    }),

  deselectReview: (reviewId: string) =>
    set((state) => ({
      selectedReviews: state.selectedReviews.filter((r) => r.id !== reviewId),
    })),

  toggleReviewSelection: (review: SelectedReview) =>
    set((state) => {
      const isSelected = state.selectedReviews.some((r) => r.id === review.id);
      if (isSelected) {
        return {
          selectedReviews: state.selectedReviews.filter(
            (r) => r.id !== review.id,
          ),
        };
      }
      return { selectedReviews: [...state.selectedReviews, review] };
    }),

  clearSelectedReviews: () => set({ selectedReviews: [] }),

  isReviewSelected: (reviewId: string) =>
    get().selectedReviews.some((r) => r.id === reviewId),

  // Prompt methods - for auto-sending messages to AI
  setPendingPrompt: (prompt: string | null) => set({ pendingPrompt: prompt }),

  consumePendingPrompt: () => {
    const prompt = get().pendingPrompt;
    set({ pendingPrompt: null });
    return prompt;
  },

  // Tab messages methods - persist messages per location+tab
  getTabMessages: (locationId: string, tabName: string) => {
    const key = `${locationId}_${tabName}`;
    return get().tabMessages[key] || [];
  },

  setTabMessages: (
    locationId: string,
    tabName: string,
    messages: StoredMessage[],
  ) =>
    set((state) => ({
      tabMessages: {
        ...state.tabMessages,
        [`${locationId}_${tabName}`]: messages,
      },
    })),

  clearTabMessages: (locationId: string, tabName: string) =>
    set((state) => {
      const key = `${locationId}_${tabName}`;
      const { [key]: _, ...rest } = state.tabMessages;
      return { tabMessages: rest };
    }),
}));
