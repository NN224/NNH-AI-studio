// app/api/inngest/route.ts
/**
 * Known Issue: Inngest Dev Server Body Parsing
 *
 * You may see "Unexpected end of JSON input" errors in development logs when the
 * Inngest Dev Server sends PUT requests for function introspection/registration.
 * These errors are benign - the requests complete successfully (200 status) and
 * functionality is not affected. This is a known Inngest v3 logging issue.
 *
 * The error occurs during:
 * - Function registration with Dev Server
 * - Function state synchronization
 * - Dev Server introspection requests
 *
 * Production environments using Inngest Cloud don't experience this issue.
 */

import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import {
  cronScheduler,
  syncLocations,
  syncReviews,
  syncLocationMedia,
  syncOrchestrator,
  syncLocationDna,
  syncLocationKb,
  syncPosts,
  processMemoryLearning,
  analyzeReviewJob,
  batchAnalyzeReviews,
  batchGenerateReplies,
  handleNewReview,
  generateDailyBrief,
  cleanupSearchCache,
  generateReviewEmbeddings,
  accountLifecycle,
  notifyNewReviews,
} from "@/lib/inngest/functions";
import { weeklyPerformanceEmail } from "@/lib/inngest/functions/weekly-performance-email";

/**
 * Inngest API Route Handler
 *
 * This endpoint serves the Inngest functions and handles all event processing.
 *
 * Architecture Overview:
 * ┌─────────────────────────────────────────────────────────────┐
 * │                     CRON Scheduler                          │
 * │              (Every hour - automated sync)                  │
 * │                  app/cron.sync_all                          │
 * └────────────────────┬────────────────────────────────────────┘
 *                      │
 *                      │ Fans out to active users (batched)
 *                      ▼
 * ┌─────────────────────────────────────────────────────────────┐
 * │              Sync Orchestrator (N users)                    │
 * │              app/sync.all (manual: false)                   │
 * │         Processes all accounts per user                     │
 * └────────────────────┬────────────────────────────────────────┘
 *                      │
 *                      │ Fans out to user's accounts
 *                      ▼
 * ┌─────────────────────────────────────────────────────────────┐
 * │              Account Location Sync (N accounts)             │
 * │              app/sync.account_locations                     │
 * │         Concurrency: 2 per accountId                        │
 * └────────────────────┬────────────────────────────────────────┘
 *                      │
 *                      │ Fans out to locations
 *                      ▼
 * ┌─────────────────────────────────────────────────────────────┐
 * │           Location Review Sync (N locations)                │
 * │             app/sync.location_reviews                       │
 * │         Concurrency: 1 per locationId                       │
 * │         Rate Limit: 10/min per accountId                    │
 * └─────────────────────────────────────────────────────────────┘
 *
 * Sync Triggers:
 * 1. Automated: CRON runs every hour → syncs all active users
 * 2. Manual: User clicks header sync button → syncs their accounts
 *
 * Production Features:
 * - Strict type-safety with EventSchemas
 * - Granular concurrency control
 * - Rate limiting per account
 * - Independent error handling (failures don't cascade)
 * - Observable execution tracking per entity
 * - Automatic retries with exponential backoff
 * - Batched processing to prevent queue overload
 *
 * Environment Variables Required:
 * - INNGEST_EVENT_KEY: Event key for sending events
 * - INNGEST_SIGNING_KEY: Signing key for secure communication
 */
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    cronScheduler, // Entry point: CRON-based orchestrator
    syncOrchestrator, // Entry point: User-level manual/programmatic orchestrator
    syncLocations, // Mid-level: Account location sync
    syncReviews, // Leaf-level: Location review sync
    syncLocationMedia, // Leaf-level: Location media sync
    syncLocationDna, // Leaf-level: Business DNA sync
    syncLocationKb, // Leaf-level: Knowledge Base sync
    syncPosts, // Post: Sync posts from Google
    processMemoryLearning, // Memory: Learn from user feedback
    analyzeReviewJob, // Review: Analyze sentiment & patterns
    batchAnalyzeReviews, // Review: Batch analysis
    batchGenerateReplies, // Review: Batch generate AI replies
    handleNewReview, // Review: Auto-reply handler for new reviews
    generateDailyBrief, // Overview: Generate daily brief (7 AM cron)
    cleanupSearchCache, // Maintenance: Delete expired search cache (7:30 AM cron)
    generateReviewEmbeddings, // Reviews: Backfill embeddings after a sync
    accountLifecycle, // Lifecycle: Inactive free accounts (4 AM cron)
    notifyNewReviews, // Notifications: New review alerts to location owner
    weeklyPerformanceEmail, // Performance: Weekly performance summary email (Monday 9 AM Dubai cron)
  ],
  servePath: "/api/inngest",
  // Add logging for debugging body parsing issues
  logLevel: process.env.NODE_ENV === "development" ? "info" : "error",
});
