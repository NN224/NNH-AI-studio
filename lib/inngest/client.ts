// lib/inngest/client.ts
import { EventSchemas, Inngest } from "inngest";

/**
 * Production-Grade Event Schema Definitions
 * Following strict type-safety and fan-out architecture patterns
 */
const eventSchemas = new EventSchemas().fromRecord<{
  /**
   * CRON trigger - Initiates the fan-out sync process
   * Dispatched every hour (cron-scheduler.ts) to sync all connected accounts
   */
  "app/cron.sync_all": {
    data: Record<string, never>;
  };

  /**
   * CRON trigger - Deletes expired semantic search cache rows
   * Also usable as a manual trigger for testing
   */
  "app/cron.cleanup_search_cache": {
    data: Record<string, never>;
  };

  /**
   * CRON trigger - Inactive free account lifecycle (pause / disconnect)
   * Also usable as a manual trigger for testing
   */
  "app/cron.account_lifecycle": {
    data: Record<string, never>;
  };
  "app/cron.weekly_performance_email": {
    data: Record<string, never>;
  };

  /**
   * Account-level sync - Fetches locations for a single Google Account
   * Part of the fan-out pattern from cron-scheduler
   */
  "app/sync.account_locations": {
    data: {
      accountId: string; // Required: Specific Google Account ID to sync
      // Optional: refresh only this location's details (no child fan-out)
      googleLocationId?: string;
      // New locations are inserted only when chosen in the profile picker...
      importGoogleLocationIds?: string[];
      // ...or, at connect, when Google returns exactly one for the account.
      autoImportIfSingle?: boolean;
    };
  };

  /**
   * Location-level sync - Fetches reviews for a single Location
   * Part of the fan-out pattern from sync-locations
   */
  "app/sync.location_reviews": {
    data: {
      locationId: string; // Required: Specific Location ID to sync
      accountId: string; // Required: For proper concurrency grouping
      fullSync?: boolean; // Optional: force a full pass instead of incremental
    };
  };

  /**
   * Global sync orchestrator - Triggers complete sync for a specific user
   * Can be manually triggered or automated
   * Fans out to all accounts owned by the user
   */
  "app/sync.all": {
    data: {
      userId: string; // Required: User/Profile ID to sync all accounts for
      manual: boolean; // Required: Whether this was manually triggered or automated
      scopeFilter?: "locations" | "reviews" | "media" | "posts"; // Optional: Limit sync to specific scope
    };
  };

  /**
   * Location Media sync - Fetches and syncs media (photos/videos) for a single Location
   * Part of the fan-out pattern from sync orchestrator
   */
  "app/sync.location_media": {
    data: {
      locationId: string; // Required: Specific Location ID to sync media for
      accountId: string; // Required: For rate limiting grouping
    };
  };

  /**
   * Location DNA sync - Creates/updates Business DNA settings for a Location
   * Independent sync that handles voice, policies, and rules configuration
   */
  "app/sync.location_dna": {
    data: {
      locationId: string; // Required: Location ID
      googleLocationId: string; // Required: Google Location ID for API calls
      accountId: string; // Required: For rate limiting
      forceRegenerate?: boolean; // Optional: Force regenerate even if exists
    };
  };

  /**
   * Location Knowledge Base sync - Creates FAQ entries for a Location
   * Independent of DNA state - checks KB table directly
   */
  "app/sync.location_kb": {
    data: {
      locationId: string; // Required: Location ID
      dnaId: string; // Required: Business DNA ID to link entries
      googleLocationId: string; // Required: Google Location ID for data extraction
      accountId: string; // Required: For rate limiting
      forceRegenerate?: boolean; // Optional: Force regenerate even if exists
    };
  };

  /**
   * Posts Sync - Fetch and sync all posts from Google Business Profile
   * Triggered to import existing posts from Google
   */
  "resource/posts.sync": {
    data: {
      locationId: string; // Required: Location ID to sync posts for
    };
  };

  /**
   * Memory Learning - Extract and store memories from positive interactions
   * Triggered when a user gives thumbs-up feedback on an AI response
   */
  "app/memory.learn_from_feedback": {
    data: {
      locationId: string; // Required: Location ID
      interactionId: string; // Required: Chat interaction ID
      feedbackType: "positive" | "negative"; // Required: Type of feedback
      userMessage: string; // Required: User's original message
      assistantResponse: string; // Required: AI's response that received feedback
      toolsUsed?: string[]; // Optional: Tools used in the response
    };
  };

  /**
   * Review Analysis - Analyze a new review for sentiment, issues, and patterns
   * Triggered when a new review is synced from Google
   */
  "app/review.analyze": {
    data: {
      reviewId: string; // Required: Review ID to analyze
      locationId: string; // Required: Location ID for pattern matching
    };
  };

  /**
   * Review Embeddings - Backfill missing embeddings for a location
   * Dispatched after a review sync so semantic features have data to work with
   */
  "app/embeddings.generate_reviews": {
    data: {
      locationId: string; // Required: Location whose reviews need embedding
    };
  };

  /**
   * Review Batch Analysis - Analyze multiple reviews in batch
   * Triggered for initial analysis of existing reviews
   */
  "app/review.batch_analyze": {
    data: {
      locationId: string; // Required: Location ID
      reviewIds: string[]; // Required: Array of review IDs to analyze
    };
  };

  /**
   * Review Created - New review detected (triggers autonomous agent)
   * Triggered when a new review is synced from Google
   * Used by autonomous agent to process new reviews based on settings
   */
  "app/review.created": {
    data: {
      reviewId: string; // Required: Review ID
      locationId: string; // Required: Location ID
      starRating: number; // Required: Star rating (1-5)
      reviewerName: string; // Required: Reviewer name
      comment: string | null; // Optional: Review comment
    };
  };

  // ===========================================
  // AUTONOMOUS AGENT EVENTS - Phase 3
  // ===========================================

  // ===========================================
  // PREDICTIVE INTELLIGENCE EVENTS - Phase 4
  // ===========================================

  // ===========================================
  // NOTIFICATIONS EVENTS - Phase 6
  // ===========================================

  /**
   * Reviews Notify - Alert owner of new reviews according to notification settings
   */
  "app/reviews.notify": {
    data: {
      locationId: string; // Required: Location ID
      reviewIds: string[]; // Required: Array of new review IDs to notify about
    };
  };

  /**
   * Batch Generate Replies - Generate AI replies for multiple reviews
   * Triggered from the UI when user selects multiple reviews
   */
  "app/review.batch_reply": {
    data: {
      locationId: string; // Required: Location ID
      reviewIds: string[]; // Required: Array of review IDs to generate replies for
      userId: string; // Required: User who triggered the batch
      mode?: "draft" | "auto_post"; // Optional: Batch processing mode (default: draft)
    };
  };

  // ===========================================
  // OVERVIEW (DAILY BRIEF) EVENTS
  // ===========================================

  // ===========================================
  // EMBEDDING PROCESSOR EVENTS
  // ===========================================

  // ===========================================
  // ADMIN EVENTS - System Monitoring
  // ===========================================
}>();

/**
 * Inngest Client Instance
 * Configured with strict event schemas for type-safety
 */
/**
 * Type-safe event schemas export
 * Use this for sendEvent calls throughout the application
 * @public used through import("@/lib/inngest/client").InngestEvents in lib/safe-action.ts
 */
export type InngestEvents = {
  "app/cron.sync_all": {
    data: Record<string, never>;
  };
  "app/cron.cleanup_search_cache": {
    data: Record<string, never>;
  };
  "app/sync.account_locations": {
    data: {
      accountId: string;
      googleLocationId?: string;
      importGoogleLocationIds?: string[];
      autoImportIfSingle?: boolean;
    };
  };
  "app/sync.location_reviews": {
    data: {
      locationId: string;
      accountId: string;
      fullSync?: boolean;
    };
  };
  "app/sync.all": {
    data: {
      userId: string;
      manual: boolean;
      scopeFilter?: "locations" | "reviews" | "media" | "posts";
    };
  };
  "app/sync.location_media": {
    data: {
      locationId: string;
      accountId: string;
    };
  };
  "app/sync.location_dna": {
    data: {
      locationId: string;
      googleLocationId: string;
      accountId: string;
      forceRegenerate?: boolean;
    };
  };
  "app/sync.location_kb": {
    data: {
      locationId: string;
      dnaId: string;
      googleLocationId: string;
      accountId: string;
      forceRegenerate?: boolean;
    };
  };
  "resource/posts.sync": {
    data: {
      locationId: string;
    };
  };
  "app/memory.learn_from_feedback": {
    data: {
      locationId: string;
      interactionId: string;
      feedbackType: "positive" | "negative";
      userMessage: string;
      assistantResponse: string;
      toolsUsed?: string[];
    };
  };
  "app/review.analyze": {
    data: {
      reviewId: string;
      locationId: string;
    };
  };
  "app/embeddings.generate_reviews": {
    data: {
      locationId: string;
    };
  };
  "app/review.batch_analyze": {
    data: {
      locationId: string;
      reviewIds: string[];
    };
  };
  "app/review.created": {
    data: {
      reviewId: string;
      locationId: string;
      starRating: number;
      reviewerName: string;
      comment: string | null;
    };
  };
  // Autonomous Agent Events
  // Phase 4: Predictions Events
  // Batch Reply Event
  "app/review.batch_reply": {
    data: {
      locationId: string;
      reviewIds: string[];
      userId: string;
      mode?: "draft" | "auto_post";
    };
  };
  // Notifications Events
  "app/reviews.notify": {
    data: {
      locationId: string;
      reviewIds: string[];
    };
  };
  // Overview Events
  // Embedding Processor Events
  // Admin Events
};

export const inngest = new Inngest({
  id: "nnh-ai-studio",
  schemas: eventSchemas,
});
