// lib/inngest/client.ts
import { EventSchemas, Inngest } from "inngest";

/**
 * Production-Grade Event Schema Definitions
 * Following strict type-safety and fan-out architecture patterns
 */
const eventSchemas = new EventSchemas().fromRecord<{
  /**
   * CRON trigger - Initiates the fan-out sync process
   * Dispatched every 6 hours to sync all connected accounts
   */
  "app/cron.sync_all": {
    data: Record<string, never>;
  };

  /**
   * Account-level sync - Fetches locations for a single Google Account
   * Part of the fan-out pattern from cron-scheduler
   */
  "app/sync.account_locations": {
    data: {
      accountId: string; // Required: Specific Google Account ID to sync
    };
  };

  /**
   * Location-level sync - Fetches reviews for a single Location
   * Part of the fan-out pattern from sync-locations
   */
  "app/sync.location_reviews": {
    data: {
      locationId: string; // Required: Specific Location ID to sync
      accountId: string;  // Required: For proper concurrency grouping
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
      accountId: string;  // Required: For rate limiting grouping
    };
  };

  /**
   * Location DNA sync - Creates/updates Business DNA settings for a Location
   * Independent sync that handles voice, policies, and rules configuration
   */
  "app/sync.location_dna": {
    data: {
      locationId: string;        // Required: Location ID
      googleLocationId: string;  // Required: Google Location ID for API calls
      accountId: string;         // Required: For rate limiting
      forceRegenerate?: boolean; // Optional: Force regenerate even if exists
    };
  };

  /**
   * Location Knowledge Base sync - Creates FAQ entries for a Location
   * Independent of DNA state - checks KB table directly
   */
  "app/sync.location_kb": {
    data: {
      locationId: string;        // Required: Location ID
      dnaId: string;             // Required: Business DNA ID to link entries
      googleLocationId: string;  // Required: Google Location ID for data extraction
      accountId: string;         // Required: For rate limiting
      forceRegenerate?: boolean; // Optional: Force regenerate even if exists
    };
  };

  /**
   * AI Processing - Generate embeddings and extract FAQs from reviews
   * Background processing separated from core sync for better reliability
   */
  "app/ai.process_reviews": {
    data: {
      locationId: string;     // Required: Location ID
      reviewIds: string[];    // Required: Array of review IDs to process
    };
  };

  /**
   * Post Publishing - Publish a post to Google Business Profile
   * Triggered when a post is created for immediate publishing
   */
  "resource/post.publish": {
    data: {
      postId: string;      // Required: Internal post ID
      locationId: string;  // Required: Location ID
    };
  };

  /**
   * Post Scheduled - Handle scheduled post publishing
   * Triggered when a post is created with a scheduled time
   */
  "resource/post.scheduled": {
    data: {
      postId: string;       // Required: Internal post ID
      locationId: string;   // Required: Location ID
      scheduledAt: string;  // Required: ISO datetime string
    };
  };

  /**
   * Post Deletion - Delete a post from Google Business Profile
   * Triggered when a published post is deleted
   */
  "resource/post.delete": {
    data: {
      postId: string;        // Required: Internal post ID
      locationId: string;    // Required: Location ID
      googlePostId: string;  // Required: Google's post resource name
    };
  };

  /**
   * Posts Sync - Fetch and sync all posts from Google Business Profile
   * Triggered to import existing posts from Google
   */
  "resource/posts.sync": {
    data: {
      locationId: string;  // Required: Location ID to sync posts for
    };
  };
}>();

/**
 * Inngest Client Instance
 * Configured with strict event schemas for type-safety
 */
export const inngest = new Inngest({
  id: "nnh-ai-studio",
  schemas: eventSchemas,
});

/**
 * Type-safe event schemas export
 * Use this for sendEvent calls throughout the application
 */
export type InngestEvents = {
  "app/cron.sync_all": {
    data: Record<string, never>;
  };
  "app/sync.account_locations": {
    data: {
      accountId: string;
    };
  };
  "app/sync.location_reviews": {
    data: {
      locationId: string;
      accountId: string;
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
  "app/ai.process_reviews": {
    data: {
      locationId: string;
      reviewIds: string[];
    };
  };
  "resource/post.publish": {
    data: {
      postId: string;
      locationId: string;
    };
  };
  "resource/post.scheduled": {
    data: {
      postId: string;
      locationId: string;
      scheduledAt: string;
    };
  };
  "resource/post.delete": {
    data: {
      postId: string;
      locationId: string;
      googlePostId: string;
    };
  };
  "resource/posts.sync": {
    data: {
      locationId: string;
    };
  };
};