/**
 * Shared Zod validation schemas for analytics
 *
 * These schemas are scoped to analytics actions only and are not intended
 * for wider reuse. They live here rather than in lib/validations/ to keep
 * analytics-specific validation logic co-located with analytics actions.
 * Only includes schemas currently in use.
 */

import { z } from "zod";

// ============================================================================
// Sentiment Analytics Schemas
// ============================================================================

export const sentimentSummarySchema = z.object({
  locationId: z.string().uuid(),
  daysBack: z.number().int().min(1).max(365).default(30),
});
