// app/api/inngest/route.ts
import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import {
  cronScheduler,
  syncLocations,
  syncReviews,
} from "@/lib/inngest/functions";

/**
 * Inngest API Route Handler
 *
 * This endpoint serves the Inngest functions and handles all event processing.
 *
 * Architecture Overview:
 * ┌─────────────────────────────────────────────────────────────┐
 * │                     CRON Scheduler                          │
 * │              (Every 6 hours or manual trigger)              │
 * │                  app/cron.sync_all                          │
 * └────────────────────┬────────────────────────────────────────┘
 *                      │
 *                      │ Fans out to...
 *                      ▼
 * ┌─────────────────────────────────────────────────────────────┐
 * │              Account Location Sync (N accounts)             │
 * │              app/sync.account_locations                     │
 * │         Concurrency: 2 per accountId                        │
 * └────────────────────┬────────────────────────────────────────┘
 *                      │
 *                      │ Fans out to...
 *                      ▼
 * ┌─────────────────────────────────────────────────────────────┐
 * │           Location Review Sync (N locations)                │
 * │             app/sync.location_reviews                       │
 * │         Concurrency: 1 per locationId                       │
 * │         Rate Limit: 10/min per accountId                    │
 * └─────────────────────────────────────────────────────────────┘
 *
 * Production Features:
 * - Strict type-safety with EventSchemas
 * - Granular concurrency control
 * - Rate limiting per account
 * - Independent error handling (failures don't cascade)
 * - Observable execution tracking per entity
 * - Automatic retries with exponential backoff
 *
 * Environment Variables Required:
 * - INNGEST_EVENT_KEY: Event key for sending events
 * - INNGEST_SIGNING_KEY: Signing key for secure communication
 */
export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [
    cronScheduler, // Entry point: CRON-based orchestrator
    syncLocations, // Mid-level: Account location sync
    syncReviews, // Leaf-level: Location review sync
  ],
});
