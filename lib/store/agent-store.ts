// lib/store/agent-store.ts
import { create } from "zustand";

/**
 * Page Context Types
 * Defines the different page types the AI assistant can understand
 */
export type PageType = "reviews" | "rankings" | "locations" | "posts" | "general";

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
  data?: ReviewsContextData | RankingsContextData | LocationsContextData | PostsContextData | null;
  suggestedActions: string[];
}

/**
 * Agent Store State
 */
interface AgentStore {
  isOpen: boolean;
  context: PageContext;
  toggle: () => void;
  open: () => void;
  close: () => void;
  setContext: (ctx: PageContext) => void;
  updateSuggestedActions: (actions: string[]) => void;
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
export const useAgentStore = create<AgentStore>((set) => ({
  isOpen: false,
  context: defaultContext,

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
}));

