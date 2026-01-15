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
      accountId: string; // Required: For proper concurrency grouping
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
   * AI Processing - Generate embeddings and extract FAQs from reviews
   * Background processing separated from core sync for better reliability
   */
  "app/ai.process_reviews": {
    data: {
      locationId: string; // Required: Location ID
      reviewIds: string[]; // Required: Array of review IDs to process
    };
  };

  /**
   * Post Publishing - Publish a post to Google Business Profile
   * Triggered when a post is created for immediate publishing
   */
  "resource/post.publish": {
    data: {
      postId: string; // Required: Internal post ID
      locationId: string; // Required: Location ID
    };
  };

  /**
   * Post Scheduled - Handle scheduled post publishing
   * Triggered when a post is created with a scheduled time
   */
  "resource/post.scheduled": {
    data: {
      postId: string; // Required: Internal post ID
      locationId: string; // Required: Location ID
      scheduledAt: string; // Required: ISO datetime string
    };
  };

  /**
   * Post Deletion - Delete a post from Google Business Profile
   * Triggered when a published post is deleted
   */
  "resource/post.delete": {
    data: {
      postId: string; // Required: Internal post ID
      locationId: string; // Required: Location ID
      googlePostId: string; // Required: Google's post resource name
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

  /**
   * Autonomous Check Location - Run monitors and anomaly detection for a location
   * Fanned out from the scheduler or triggered manually
   */
  "app/autonomous.check_location": {
    data: {
      locationId: string; // Required: Location ID to check
      locationName?: string; // Optional: Location name for logging
    };
  };

  /**
   * Autonomous Execute Action - Execute an approved agent action
   * Triggered when an action is approved for execution
   */
  "app/autonomous.execute_action": {
    data: {
      actionId: string; // Required: Action ID to execute
      actionType: string; // Required: Type of action (reply_to_review, create_ticket, etc.)
      locationId: string; // Required: Location ID for grouping
    };
  };

  /**
   * Autonomous Manual Trigger - Manually trigger an autonomous check
   * Can be called from dashboard or API
   */
  "app/autonomous.trigger": {
    data: {
      locationId: string; // Required: Location ID to check
      userId: string; // Required: User who triggered the check
    };
  };

  /**
   * Notification Send - Send a notification through configured channels
   * Triggered by autonomous agent or other systems
   */
  "app/notification.send": {
    data: {
      locationId: string; // Required: Location ID
      title: string; // Required: Notification title
      body: string; // Required: Notification body
      priority: string; // Required: urgent | important | opportunity
      category: string; // Required: Notification category
      actionUrl?: string; // Optional: URL to navigate to
      metadata?: Record<string, unknown>; // Optional: Additional data
    };
  };

  /**
   * Post Create - Create a new post (from autonomous agent)
   * Similar to resource/post.publish but for agent-initiated posts
   */
  "app/post.create": {
    data: {
      locationId: string; // Required: Location ID
      summary: string; // Required: Post content
      topicType: string; // Required: STANDARD, EVENT, OFFER, ALERT
      callToAction?: {
        // Optional: Call to action button
        actionType: string;
        url?: string;
      };
      source: string; // Required: Source of the post (autonomous_agent, user, etc.)
    };
  };

  // ===========================================
  // PREDICTIVE INTELLIGENCE EVENTS - Phase 4
  // ===========================================

  /**
   * Record Metrics - Record daily metrics for a location
   * Fanned out from the scheduler
   */
  "app/predictions.record_metrics": {
    data: {
      locationId: string; // Required: Location ID
      locationName?: string; // Optional: Location name for logging
    };
  };

  /**
   * Generate Predictions - Generate predictions for a location
   * Fanned out from the scheduler or triggered manually
   */
  "app/predictions.generate": {
    data: {
      locationId: string; // Required: Location ID
      locationName?: string; // Optional: Location name for logging
    };
  };

  /**
   * Manual Prediction Trigger - Manually trigger prediction generation
   */
  "app/predictions.trigger": {
    data: {
      locationId: string; // Required: Location ID
    };
  };

  // ===========================================
  // COMPETITIVE INTELLIGENCE EVENTS - Phase 5
  // ===========================================

  /**
   * Sync Competitor - Fetch and update competitor data
   * Fanned out from the scheduler
   */
  "app/competitive.sync_competitor": {
    data: {
      competitorId: string; // Required: Competitor ID
      competitorName: string; // Required: Competitor name
      locationId: string; // Required: Location ID for grouping
      googlePlaceId?: string; // Optional: Google Place ID for API calls
    };
  };

  /**
   * Generate Insights - Generate competitive insights for a location
   */
  "app/competitive.generate_insights": {
    data: {
      locationId: string; // Required: Location ID
      trigger: string; // Required: What triggered the insight generation
      competitorId?: string; // Optional: Specific competitor that triggered
    };
  };

  /**
   * Trigger Competitor Sync - Manually trigger competitor sync for a location
   */
  "app/competitive.trigger_sync": {
    data: {
      locationId: string; // Required: Location ID
    };
  };

  // ===========================================
  // NOTIFICATIONS EVENTS - Phase 6
  // ===========================================

  /**
   * Send Daily Digest - Send digest email to a user
   */
  "app/notification.send_digest": {
    data: {
      profileId: string; // Required: User profile ID
      locationId?: string; // Optional: Specific location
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
    };
  };

  // ===========================================
  // OVERVIEW (DAILY BRIEF) EVENTS
  // ===========================================

  /**
   * Generate Post Suggestion - Generate a single post suggestion for a location
   * Fanned out from daily post generation scheduler
   */
  "app/overview.generate_post": {
    data: {
      locationId: string; // Required: Location ID
      locationName: string; // Required: Location name
      dna: unknown; // Required: Business DNA object
    };
  };

  /**
   * Send Overview Digest - Send overview/daily brief email to a user
   * Triggered by scheduler or manually
   */
  "app/overview.send_digest": {
    data: {
      profileId: string; // Required: User profile ID
      locations: Array<{
        locationId: string;
        locationName: string;
      }>; // Required: Locations to include in digest
    };
  };

  // ===========================================
  // EMBEDDING PROCESSOR EVENTS
  // ===========================================

  /**
   * Process Table Embeddings - Process pending embeddings for a specific table
   * Fanned out from the scheduler
   */
  "app/embeddings.process_table": {
    data: {
      table: string; // Required: Table name to process
    };
  };

  /**
   * Trigger Embedding Processing - Manual trigger for embedding processing
   * Can be called from admin dashboard or API
   */
  "app/embeddings.trigger": {
    data: {
      table?: string; // Optional: Specific table to process, or all if not provided
    };
  };

  // ===========================================
  // ADMIN EVENTS - System Monitoring
  // ===========================================

  /**
   * Critical Alert - Send critical system alert email to owners
   * Triggered when critical system failures are detected
   */
  "admin/alert.critical": {
    data: {
      component: string; // Required: Component name (e.g., "Database", "System")
      message: string; // Required: Alert message
      details?: unknown; // Optional: Additional details about the alert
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
  "app/autonomous.check_location": {
    data: {
      locationId: string;
      locationName?: string;
    };
  };
  "app/autonomous.execute_action": {
    data: {
      actionId: string;
      actionType: string;
      locationId: string;
    };
  };
  "app/autonomous.trigger": {
    data: {
      locationId: string;
      userId: string;
    };
  };
  "app/notification.send": {
    data: {
      locationId: string;
      title: string;
      body: string;
      priority: string;
      category: string;
      actionUrl?: string;
      metadata?: Record<string, unknown>;
    };
  };
  "app/post.create": {
    data: {
      locationId: string;
      summary: string;
      topicType: string;
      callToAction?: {
        actionType: string;
        url?: string;
      };
      source: string;
    };
  };
  // Phase 4: Predictions Events
  "app/predictions.record_metrics": {
    data: {
      locationId: string;
      locationName?: string;
    };
  };
  "app/predictions.generate": {
    data: {
      locationId: string;
      locationName?: string;
    };
  };
  "app/predictions.trigger": {
    data: {
      locationId: string;
    };
  };
  // Phase 5: Competitive Events
  "app/competitive.sync_competitor": {
    data: {
      competitorId: string;
      competitorName: string;
      locationId: string;
      googlePlaceId?: string;
    };
  };
  "app/competitive.generate_insights": {
    data: {
      locationId: string;
      trigger: string;
      competitorId?: string;
    };
  };
  "app/competitive.trigger_sync": {
    data: {
      locationId: string;
    };
  };
  // Batch Reply Event
  "app/review.batch_reply": {
    data: {
      locationId: string;
      reviewIds: string[];
      userId: string;
    };
  };
  // Overview Events
  "app/overview.generate_post": {
    data: {
      locationId: string;
      locationName: string;
      dna: unknown;
    };
  };
  "app/overview.send_digest": {
    data: {
      profileId: string;
      locations: Array<{
        locationId: string;
        locationName: string;
      }>;
    };
  };
  // Embedding Processor Events
  "app/embeddings.process_table": {
    data: {
      table: string;
    };
  };
  "app/embeddings.trigger": {
    data: {
      table?: string;
    };
  };
  // Admin Events
  "admin/alert.critical": {
    data: {
      component: string;
      message: string;
      details?: unknown;
    };
  };
};
