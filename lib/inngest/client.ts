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
      scopeFilter?: "locations" | "reviews" | "media"; // Optional: Limit sync to specific scope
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
      scopeFilter?: "locations" | "reviews" | "media";
    };
  };
  "app/sync.location_media": {
    data: {
      locationId: string;
      accountId: string;
    };
  };
};