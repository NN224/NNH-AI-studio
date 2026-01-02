"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/safe-action";
import {
  profiles,
  locations,
  googleAccounts,
  reviews,
  knowledgeBase,
  businessDna,
} from "@/lib/db/schema";
import { generateText } from "ai";
import { google, anthropic } from "@/lib/ai/config";
import { count, isNull, notInArray, sql, eq, and, lt, isNotNull } from "drizzle-orm";
import { inngest } from "@/lib/inngest/client";

const OWNER_EMAIL = "admin@nnh.ae";

const REQUIRED_ENV_VARS = [
  // Database
  "DATABASE_URL",
  // Supabase
  "NEXT_PUBLIC_SUPABASE_URL",
  "NEXT_PUBLIC_SUPABASE_ANON_KEY",
  "SUPABASE_SERVICE_ROLE_KEY",
  // Google
  "GOOGLE_CLIENT_ID",
  "GOOGLE_CLIENT_SECRET",
  // AI
  "GOOGLE_GENERATIVE_AI_API_KEY",
  "ANTHROPIC_API_KEY",
  // Inngest
  "INNGEST_SIGNING_KEY",
  "INNGEST_EVENT_KEY",
  // Upstash Redis
  "UPSTASH_REDIS_REST_URL",
  "UPSTASH_REDIS_REST_TOKEN",
] as const;

export interface SystemHealthResult {
  status: "ok" | "error";
  dbConnected: boolean;
  dbLatency: number;
  missingVars: string[];
  checkedAt: string;
}

export interface IntegrationStatus {
  id: string;
  name: string;
  description: string;
  status: "online" | "offline" | "degraded";
  latency: number;
  category: "google" | "ai" | "background" | "database" | "storage";
  errorMessage?: string;
  details?: Record<string, string | number | boolean>;
}

export interface IntegrationsResult {
  status: "ok" | "warning" | "error";
  score: number; // 0-100
  integrations: IntegrationStatus[];
  summary: {
    total: number;
    online: number;
    offline: number;
    degraded: number;
  };
  checkedAt: string;
}

export interface DataIntegrityIssue {
  id: string;
  name: string;
  description: string;
  count: number;
  severity: "low" | "medium" | "high" | "critical";
  category: "orphaned" | "missing" | "invalid" | "stale" | "duplicate" | "sync";
  fixable: boolean;
  fixAction?: string;
}

export interface DataIntegrityResult {
  status: "ok" | "warning" | "error" | "critical";
  score: number; // 0-100
  issues: DataIntegrityIssue[];
  stats: {
    totalProfiles: number;
    totalLocations: number;
    totalReviews: number;
    totalKB: number;
    totalAccounts: number;
    totalBrandDna: number;
  };
  totalIssues: number;
  checkedAt: string;
}

const checkSystemHealthSchema = z.object({});

export const checkSystemHealthAction = createSafeAction(
  checkSystemHealthSchema,
  async (_input, ctx): Promise<SystemHealthResult> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    let dbConnected = false;
    let dbLatency = 0;
    const missingVars: string[] = [];

    // Check database connection
    try {
      const startTime = performance.now();
      await db.select().from(profiles).limit(1);
      dbLatency = Math.round(performance.now() - startTime);
      dbConnected = true;
    } catch {
      dbConnected = false;
      dbLatency = -1;
    }

    // Check environment variables
    for (const envVar of REQUIRED_ENV_VARS) {
      if (!process.env[envVar]) {
        missingVars.push(envVar);
      }
    }

    const status = dbConnected && missingVars.length === 0 ? "ok" : "error";

    return {
      status,
      dbConnected,
      dbLatency,
      missingVars,
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Check Integrations - ENHANCED VERSION
// ============================================================================

const checkIntegrationsSchema = z.object({});

// Database Health Check
async function checkDatabase(db: typeof import("@/lib/db").db): Promise<IntegrationStatus> {
  const startTime = performance.now();

  try {
    // Test basic query
    await db.execute(sql`SELECT 1 as test, NOW() as time`);
    const latency = Math.round(performance.now() - startTime);

    // Check connection pool (if degraded response time)
    const status = latency > 500 ? "degraded" : "online";

    return {
      id: "database",
      name: "PostgreSQL Database",
      description: "Main database connection (Supabase)",
      status,
      latency,
      category: "database",
      details: {
        responseTime: `${latency}ms`,
        healthy: latency < 500,
      },
    };
  } catch (error) {
    return {
      id: "database",
      name: "PostgreSQL Database",
      description: "Main database connection (Supabase)",
      status: "offline",
      latency: -1,
      category: "database",
      errorMessage: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

// Google OAuth Check
async function checkGoogleOAuth(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;

  const missing: string[] = [];
  if (!clientId) missing.push("GOOGLE_CLIENT_ID");
  if (!clientSecret) missing.push("GOOGLE_CLIENT_SECRET");

  if (missing.length > 0) {
    return {
      id: "google-oauth",
      name: "Google OAuth",
      description: "Google sign-in and account linking",
      status: "offline",
      latency: -1,
      category: "google",
      errorMessage: `Missing: ${missing.join(", ")}`,
    };
  }

  return {
    id: "google-oauth",
    name: "Google OAuth",
    description: "Google sign-in and account linking",
    status: "online",
    latency: Math.round(performance.now() - startTime),
    category: "google",
    details: {
      configured: true,
    },
  };
}

// Google Business Profile API Check
async function checkGoogleBusinessAPI(db: typeof import("@/lib/db").db): Promise<IntegrationStatus> {
  const startTime = performance.now();

  try {
    // Check if we have any connected accounts with valid tokens
    const [accountsResult] = await db
      .select({ count: count() })
      .from(googleAccounts);
    
    const [expiredResult] = await db
      .select({ count: count() })
      .from(googleAccounts)
      .where(
        and(
          isNotNull(googleAccounts.tokenExpiresAt),
          lt(googleAccounts.tokenExpiresAt, new Date())
        )
      );

    const totalAccounts = accountsResult?.count ?? 0;
    const expiredAccounts = expiredResult?.count ?? 0;
    const healthyAccounts = totalAccounts - expiredAccounts;
    const latency = Math.round(performance.now() - startTime);

    if (totalAccounts === 0) {
      return {
        id: "google-business-api",
        name: "Google Business Profile API",
        description: "Access to manage business locations & reviews",
        status: "degraded",
        latency,
        category: "google",
        errorMessage: "No Google accounts connected",
        details: {
          totalAccounts: 0,
          healthyAccounts: 0,
          expiredAccounts: 0,
        },
      };
    }

    const status = expiredAccounts > 0 
      ? (healthyAccounts > 0 ? "degraded" : "offline")
      : "online";

    return {
      id: "google-business-api",
      name: "Google Business Profile API",
      description: "Access to manage business locations & reviews",
      status,
      latency,
      category: "google",
      errorMessage: expiredAccounts > 0 
        ? `${expiredAccounts} account(s) need re-authentication`
        : undefined,
      details: {
        totalAccounts,
        healthyAccounts,
        expiredAccounts,
      },
    };
  } catch (error) {
    return {
      id: "google-business-api",
      name: "Google Business Profile API",
      description: "Access to manage business locations & reviews",
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      category: "google",
      errorMessage: error instanceof Error ? error.message : "Check failed",
    };
  }
}

// Gemini AI Check
async function checkGemini(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) {
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI model for embeddings and text generation",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: "Missing GOOGLE_GENERATIVE_AI_API_KEY",
    };
  }

  try {
    await generateText({
      model: google("gemini-2.0-flash"),
      prompt: "Reply with OK",
      maxRetries: 1,
    });

    const latency = Math.round(performance.now() - startTime);
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI model for embeddings and text generation",
      status: latency > 5000 ? "degraded" : "online",
      latency,
      category: "ai",
      details: {
        model: "gemini-2.0-flash",
        responseTime: `${latency}ms`,
      },
    };
  } catch (error) {
    return {
      id: "gemini",
      name: "Google Gemini",
      description: "AI model for embeddings and text generation",
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      category: "ai",
      errorMessage: error instanceof Error ? error.message : "API call failed",
    };
  }
}

// Anthropic Claude Check
async function checkAnthropic(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  if (!process.env.ANTHROPIC_API_KEY) {
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI model for intelligent responses",
      status: "offline",
      latency: -1,
      category: "ai",
      errorMessage: "Missing ANTHROPIC_API_KEY",
    };
  }

  try {
    await generateText({
      model: anthropic("claude-haiku-4-5-20251001"),
      prompt: "Reply with OK",
      maxRetries: 1,
    });

    const latency = Math.round(performance.now() - startTime);
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI model for intelligent responses",
      status: latency > 5000 ? "degraded" : "online",
      latency,
      category: "ai",
      details: {
        model: "claude-haiku-4-5-20251001",
        responseTime: `${latency}ms`,
      },
    };
  } catch (error) {
    return {
      id: "anthropic",
      name: "Anthropic Claude",
      description: "AI model for intelligent responses",
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      category: "ai",
      errorMessage: error instanceof Error ? error.message : "API call failed",
    };
  }
}

// Inngest Background Jobs Check
async function checkInngest(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  const signingKey = process.env.INNGEST_SIGNING_KEY;
  const eventKey = process.env.INNGEST_EVENT_KEY;

  const missing: string[] = [];
  if (!signingKey) missing.push("INNGEST_SIGNING_KEY");
  if (!eventKey) missing.push("INNGEST_EVENT_KEY");

  if (missing.length > 0) {
    return {
      id: "inngest",
      name: "Inngest",
      description: "Background job processing for syncs and tasks",
      status: "offline",
      latency: -1,
      category: "background",
      errorMessage: `Missing: ${missing.join(", ")}`,
    };
  }

  // Try to check Inngest dashboard API if available
  try {
    const baseUrl = process.env.INNGEST_BASE_URL || "https://api.inngest.com";
    const response = await fetch(`${baseUrl}/health`, {
      method: "GET",
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);

    const latency = Math.round(performance.now() - startTime);

    if (response?.ok) {
      return {
        id: "inngest",
        name: "Inngest",
        description: "Background job processing for syncs and tasks",
        status: "online",
        latency,
        category: "background",
        details: {
          configured: true,
          apiReachable: true,
        },
      };
    }

    // Keys configured but can't reach API (might be fine in dev)
    return {
      id: "inngest",
      name: "Inngest",
      description: "Background job processing for syncs and tasks",
      status: "degraded",
      latency,
      category: "background",
      errorMessage: "Keys configured but API health check failed",
      details: {
        configured: true,
        apiReachable: false,
      },
    };
  } catch {
    return {
      id: "inngest",
      name: "Inngest",
      description: "Background job processing for syncs and tasks",
      status: "degraded",
      latency: Math.round(performance.now() - startTime),
      category: "background",
      errorMessage: "Keys configured, API check timed out",
      details: {
        configured: true,
      },
    };
  }
}

// Upstash Redis Check
async function checkUpstashRedis(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
  const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;

  if (!redisUrl || !redisToken) {
    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting and caching service",
      status: "offline",
      latency: -1,
      category: "database",
      errorMessage: "Missing UPSTASH_REDIS_REST_URL or UPSTASH_REDIS_REST_TOKEN",
    };
  }

  try {
    // Test Redis connection with a simple PING
    const response = await fetch(`${redisUrl}/ping`, {
      headers: {
        Authorization: `Bearer ${redisToken}`,
      },
      signal: AbortSignal.timeout(5000),
    });

    const latency = Math.round(performance.now() - startTime);

    if (response.ok) {
      const data = await response.json();
      return {
        id: "upstash-redis",
        name: "Upstash Redis",
        description: "Rate limiting and caching service",
        status: latency > 500 ? "degraded" : "online",
        latency,
        category: "database",
        details: {
          response: data.result || "PONG",
          healthy: true,
        },
      };
    }

    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting and caching service",
      status: "offline",
      latency,
      category: "database",
      errorMessage: `HTTP ${response.status}: ${response.statusText}`,
    };
  } catch (error) {
    return {
      id: "upstash-redis",
      name: "Upstash Redis",
      description: "Rate limiting and caching service",
      status: "offline",
      latency: Math.round(performance.now() - startTime),
      category: "database",
      errorMessage: error instanceof Error ? error.message : "Connection failed",
    };
  }
}

// Supabase Storage Check (if using)
async function checkSupabaseStorage(): Promise<IntegrationStatus> {
  const startTime = performance.now();

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseKey) {
    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage for images and documents",
      status: "offline",
      latency: -1,
      category: "storage",
      errorMessage: "Missing Supabase configuration",
    };
  }

  try {
    // Just check if Supabase URL is reachable
    const response = await fetch(`${supabaseUrl}/rest/v1/`, {
      method: "HEAD",
      headers: {
        apikey: supabaseKey,
      },
      signal: AbortSignal.timeout(5000),
    }).catch(() => null);

    const latency = Math.round(performance.now() - startTime);

    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage for images and documents",
      status: response ? "online" : "degraded",
      latency,
      category: "storage",
      details: {
        configured: true,
      },
    };
  } catch {
    return {
      id: "supabase-storage",
      name: "Supabase Storage",
      description: "File storage for images and documents",
      status: "degraded",
      latency: Math.round(performance.now() - startTime),
      category: "storage",
      errorMessage: "Connection check timed out",
    };
  }
}

export const checkIntegrationsAction = createSafeAction(
  checkIntegrationsSchema,
  async (_input, ctx): Promise<IntegrationsResult> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    // Run all integration checks in parallel
    const integrations = await Promise.all([
      checkDatabase(db),
      checkUpstashRedis(),
      checkGoogleOAuth(),
      checkGoogleBusinessAPI(db),
      checkGemini(),
      checkAnthropic(),
      checkInngest(),
      checkSupabaseStorage(),
    ]);

    // Calculate summary
    const summary = {
      total: integrations.length,
      online: integrations.filter((i) => i.status === "online").length,
      offline: integrations.filter((i) => i.status === "offline").length,
      degraded: integrations.filter((i) => i.status === "degraded").length,
    };

    // Calculate score
    let score = 100;
    for (const integration of integrations) {
      if (integration.status === "offline") {
        score -= 20; // Critical services
      } else if (integration.status === "degraded") {
        score -= 10;
      }
    }
    score = Math.max(0, score);

    // Determine overall status
    const status = 
      summary.offline > 0 ? "error" :
      summary.degraded > 0 ? "warning" : "ok";

    return {
      status,
      score,
      integrations,
      summary,
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Check Data Integrity - ENHANCED VERSION
// ============================================================================

const checkDataIntegritySchema = z.object({});

export const checkDataIntegrityAction = createSafeAction(
  checkDataIntegritySchema,
  async (_input, ctx): Promise<DataIntegrityResult> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const issues: DataIntegrityIssue[] = [];

    // Get basic stats first
    const [profilesCount] = await db.select({ count: count() }).from(profiles);
    const [locationsCount] = await db.select({ count: count() }).from(locations);
    const [reviewsCount] = await db.select({ count: count() }).from(reviews);
    const [kbCount] = await db.select({ count: count() }).from(knowledgeBase);
    const [accountsCount] = await db.select({ count: count() }).from(googleAccounts);
    const [dnaCount] = await db.select({ count: count() }).from(businessDna);

    const stats = {
      totalProfiles: profilesCount?.count ?? 0,
      totalLocations: locationsCount?.count ?? 0,
      totalReviews: reviewsCount?.count ?? 0,
      totalKB: kbCount?.count ?? 0,
      totalAccounts: accountsCount?.count ?? 0,
      totalBrandDna: dnaCount?.count ?? 0,
    };

    // ========================================================================
    // CRITICAL CHECKS
    // ========================================================================

    // 1. Orphaned Locations (accountId references non-existent google_accounts)
    const validAccountIds = db.select({ id: googleAccounts.id }).from(googleAccounts);
    const [orphanedLocationsResult] = await db
      .select({ count: count() })
      .from(locations)
      .where(notInArray(locations.accountId, validAccountIds));

    if ((orphanedLocationsResult?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-locations",
        name: "Orphaned Locations",
        description: "Locations linked to deleted Google accounts - these locations cannot sync",
        count: orphanedLocationsResult?.count ?? 0,
        severity: "critical",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-locations",
      });
    }

    // 2. Orphaned Reviews (locationId references non-existent locations)
    const validLocationIds = db.select({ id: locations.id }).from(locations);
    const [orphanedReviewsResult] = await db
      .select({ count: count() })
      .from(reviews)
      .where(notInArray(reviews.locationId, validLocationIds));

    if ((orphanedReviewsResult?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-reviews",
        name: "Orphaned Reviews",
        description: "Reviews linked to deleted locations - taking up database space",
        count: orphanedReviewsResult?.count ?? 0,
        severity: "critical",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-reviews",
      });
    }

    // 3. Orphaned Knowledge Base entries (dnaId references non-existent business_dna)
    const validDnaIds = db.select({ id: businessDna.id }).from(businessDna);
    const [orphanedKBResult] = await db
      .select({ count: count() })
      .from(knowledgeBase)
      .where(notInArray(knowledgeBase.dnaId, validDnaIds));

    if ((orphanedKBResult?.count ?? 0) > 0) {
      issues.push({
        id: "orphaned-kb",
        name: "Orphaned Knowledge Base",
        description: "KB entries linked to deleted locations",
        count: orphanedKBResult?.count ?? 0,
        severity: "high",
        category: "orphaned",
        fixable: true,
        fixAction: "delete-orphaned-kb",
      });
    }

    // ========================================================================
    // HIGH SEVERITY CHECKS
    // ========================================================================

    // 4. Reviews without embeddings (only count reviews WITH text content)
    // Rating-only reviews (no comment) cannot have embeddings - this is expected
    const [reviewsNoEmbedding] = await db
      .select({ count: count() })
      .from(reviews)
      .where(
        and(
          isNull(reviews.embedding),
          isNotNull(reviews.comment),
          sql`LENGTH(${reviews.comment}) > 0`
        )
      );

    if ((reviewsNoEmbedding?.count ?? 0) > 0) {
      issues.push({
        id: "reviews-no-embedding",
        name: "Reviews Missing Embeddings",
        description: "Reviews with text not processed for AI search - semantic search won't find them",
        count: reviewsNoEmbedding?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: true,
        fixAction: "generate-review-embeddings",
      });
    }

    // 5. Knowledge Base without embeddings
    const [kbNoEmbedding] = await db
      .select({ count: count() })
      .from(knowledgeBase)
      .where(isNull(knowledgeBase.embedding));

    if ((kbNoEmbedding?.count ?? 0) > 0) {
      issues.push({
        id: "kb-no-embedding",
        name: "Knowledge Base Missing Embeddings",
        description: "KB entries not processed for AI - won't be used in AI responses",
        count: kbNoEmbedding?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: true,
        fixAction: "generate-kb-embeddings",
      });
    }

    // 6. Locations without any reviews synced
    const locationsWithReviews = db
      .select({ locationId: reviews.locationId })
      .from(reviews)
      .groupBy(reviews.locationId);
    
    const [locationsNoReviews] = await db
      .select({ count: count() })
      .from(locations)
      .where(notInArray(locations.id, locationsWithReviews));

    if ((locationsNoReviews?.count ?? 0) > 0) {
      issues.push({
        id: "locations-no-reviews",
        name: "Locations Without Reviews",
        description: "Locations with no reviews - check if Google account is connected and not expired",
        count: locationsNoReviews?.count ?? 0,
        severity: "medium",
        category: "sync",
        fixable: true,
        fixAction: "sync-location-reviews",
      });
    }

    // ========================================================================
    // MEDIUM SEVERITY CHECKS
    // ========================================================================

    // 7. Reviews without reply (unanswered)
    const [unansweredReviews] = await db
      .select({ count: count() })
      .from(reviews)
      .where(eq(reviews.isReplied, false));

    if ((unansweredReviews?.count ?? 0) > 0) {
      issues.push({
        id: "unanswered-reviews",
        name: "Unanswered Reviews",
        description: "Reviews that haven't been replied to yet",
        count: unansweredReviews?.count ?? 0,
        severity: "medium",
        category: "missing",
        fixable: false,
      });
    }

    // 8. Negative reviews (1-2 stars) without reply
    const [negativeNoReply] = await db
      .select({ count: count() })
      .from(reviews)
      .where(
        and(
          eq(reviews.isReplied, false),
          sql`${reviews.starRating} <= 2`
        )
      );

    if ((negativeNoReply?.count ?? 0) > 0) {
      issues.push({
        id: "negative-no-reply",
        name: "Negative Reviews Without Reply",
        description: "1-2 star reviews that need urgent attention!",
        count: negativeNoReply?.count ?? 0,
        severity: "high",
        category: "missing",
        fixable: false,
      });
    }

    // 9. Locations without primary category
    const [locationsNoCategory] = await db
      .select({ count: count() })
      .from(locations)
      .where(isNull(locations.primaryCategory));

    if ((locationsNoCategory?.count ?? 0) > 0) {
      issues.push({
        id: "locations-no-category",
        name: "Locations Missing Category",
        description: "Locations without a primary business category set",
        count: locationsNoCategory?.count ?? 0,
        severity: "low",
        category: "missing",
        fixable: false,
      });
    }

    // 10. Locations without phone number
    const [locationsNoPhone] = await db
      .select({ count: count() })
      .from(locations)
      .where(isNull(locations.phone));

    if ((locationsNoPhone?.count ?? 0) > 0) {
      issues.push({
        id: "locations-no-phone",
        name: "Locations Missing Phone",
        description: "Locations without a phone number configured",
        count: locationsNoPhone?.count ?? 0,
        severity: "low",
        category: "missing",
        fixable: false,
      });
    }

    // 11. Locations without website
    const [locationsNoWebsite] = await db
      .select({ count: count() })
      .from(locations)
      .where(isNull(locations.websiteUrl));

    if ((locationsNoWebsite?.count ?? 0) > 0) {
      issues.push({
        id: "locations-no-website",
        name: "Locations Missing Website",
        description: "Locations without a website URL",
        count: locationsNoWebsite?.count ?? 0,
        severity: "low",
        category: "missing",
        fixable: false,
      });
    }

    // 12. Stale locations (not synced in 7+ days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const [staleLocations] = await db
      .select({ count: count() })
      .from(locations)
      .where(
        and(
          isNotNull(locations.lastSyncAt),
          lt(locations.lastSyncAt, sevenDaysAgo)
        )
      );

    if ((staleLocations?.count ?? 0) > 0) {
      issues.push({
        id: "stale-locations",
        name: "Stale Locations",
        description: "Locations not synced in the last 7 days",
        count: staleLocations?.count ?? 0,
        severity: "medium",
        category: "stale",
        fixable: true,
        fixAction: "sync-stale-locations",
      });
    }

    // 13. Google accounts with expired/invalid tokens
    const [expiredTokens] = await db
      .select({ count: count() })
      .from(googleAccounts)
      .where(
        and(
          isNotNull(googleAccounts.tokenExpiresAt),
          lt(googleAccounts.tokenExpiresAt, new Date())
        )
      );

    if ((expiredTokens?.count ?? 0) > 0) {
      issues.push({
        id: "expired-tokens",
        name: "Expired Google Tokens",
        description: "Google accounts with expired access tokens - need re-authentication",
        count: expiredTokens?.count ?? 0,
        severity: "critical",
        category: "invalid",
        fixable: false,
      });
    }

    // 14. Google accounts without any locations
    const accountsWithLocations = db
      .select({ accountId: locations.accountId })
      .from(locations)
      .groupBy(locations.accountId);

    const [accountsNoLocations] = await db
      .select({ count: count() })
      .from(googleAccounts)
      .where(notInArray(googleAccounts.id, accountsWithLocations));

    if ((accountsNoLocations?.count ?? 0) > 0) {
      issues.push({
        id: "accounts-no-locations",
        name: "Empty Google Accounts",
        description: "Google accounts with no locations synced",
        count: accountsNoLocations?.count ?? 0,
        severity: "low",
        category: "missing",
        fixable: false,
      });
    }

    // 15. Locations without Brand DNA configured
    const locationsWithDna = db
      .select({ locationId: businessDna.locationId })
      .from(businessDna);

    const [locationsNoDna] = await db
      .select({ count: count() })
      .from(locations)
      .where(notInArray(locations.id, locationsWithDna));

    if ((locationsNoDna?.count ?? 0) > 0) {
      issues.push({
        id: "locations-no-dna",
        name: "Locations Without Brand DNA",
        description: "Locations without Brand DNA configured - AI replies will use generic settings",
        count: locationsNoDna?.count ?? 0,
        severity: "medium",
        category: "missing",
        fixable: false,
      });
    }

    // 16. Brand DNA without businessType (incomplete setup)
    const [incompleteDna] = await db
      .select({ count: count() })
      .from(businessDna)
      .where(isNull(businessDna.businessType));

    if ((incompleteDna?.count ?? 0) > 0) {
      issues.push({
        id: "incomplete-dna",
        name: "Incomplete Brand DNA",
        description: "Brand DNA entries missing businessType - AI won't know what type of business this is",
        count: incompleteDna?.count ?? 0,
        severity: "medium",
        category: "missing",
        fixable: false,
      });
    }

    // ========================================================================
    // Calculate Score
    // ========================================================================

    let score = 100;
    for (const issue of issues) {
      switch (issue.severity) {
        case "critical":
          score -= Math.min(25, issue.count * 5);
          break;
        case "high":
          score -= Math.min(15, issue.count * 2);
          break;
        case "medium":
          score -= Math.min(10, issue.count);
          break;
        case "low":
          score -= Math.min(5, issue.count * 0.5);
          break;
      }
    }
    score = Math.max(0, Math.round(score));

    // Determine overall status
    const hasCritical = issues.some((i) => i.severity === "critical");
    const hasHigh = issues.some((i) => i.severity === "high");
    const totalIssues = issues.reduce((sum, issue) => sum + issue.count, 0);

    const status: DataIntegrityResult["status"] =
      hasCritical ? "critical" :
      hasHigh ? "error" :
      totalIssues > 0 ? "warning" : "ok";

    return {
      status,
      score,
      issues,
      stats,
      totalIssues,
      checkedAt: new Date().toISOString(),
    };
  }
);

// ============================================================================
// Fix Data Integrity Issues
// ============================================================================

const fixDataIntegritySchema = z.object({
  action: z.enum([
    "delete-orphaned-locations",
    "delete-orphaned-reviews", 
    "delete-orphaned-kb",
    "generate-review-embeddings",
    "generate-kb-embeddings",
    "sync-location-reviews",
    "sync-stale-locations",
  ]),
});

export const fixDataIntegrityAction = createSafeAction(
  fixDataIntegritySchema,
  async (input, ctx): Promise<{ success: boolean; message: string; affected: number }> => {
    const { db, user } = ctx;

    // Owner-only check
    if (user.email !== OWNER_EMAIL) {
      throw new Error("Unauthorized: Owner access required");
    }

    const { action } = input;

    switch (action) {
      case "delete-orphaned-locations": {
        const validAccountIds = db.select({ id: googleAccounts.id }).from(googleAccounts);
        const deleted = await db
          .delete(locations)
          .where(notInArray(locations.accountId, validAccountIds))
          .returning({ id: locations.id });
        return {
          success: true,
          message: "Deleted orphaned locations",
          affected: deleted.length,
        };
      }

      case "delete-orphaned-reviews": {
        const validLocationIds = db.select({ id: locations.id }).from(locations);
        const deleted = await db
          .delete(reviews)
          .where(notInArray(reviews.locationId, validLocationIds))
          .returning({ id: reviews.id });
        return {
          success: true,
          message: "Deleted orphaned reviews",
          affected: deleted.length,
        };
      }

      case "delete-orphaned-kb": {
        const validDnaIds = db.select({ id: businessDna.id }).from(businessDna);
        const deleted = await db
          .delete(knowledgeBase)
          .where(notInArray(knowledgeBase.dnaId, validDnaIds))
          .returning({ id: knowledgeBase.id });
        return {
          success: true,
          message: "Deleted orphaned knowledge base entries",
          affected: deleted.length,
        };
      }

      case "generate-review-embeddings": {
        // Get count of reviews without embeddings
        const [reviewCount] = await db
          .select({ count: sql`count(*)`.mapWith(Number) })
          .from(reviews)
          .where(isNull(reviews.embedding));

        // Trigger sync for all user accounts (reviews sync includes embedding generation)
        await inngest.send({
          name: "app/sync.all",
          data: {
            userId: user.id,
            manual: true,
            scopeFilter: "reviews",
          },
        });

        return {
          success: true,
          message: "Review embedding generation triggered via Inngest",
          affected: reviewCount?.count ?? 0,
        };
      }

      case "generate-kb-embeddings": {
        // Get KB entries without embeddings
        const kbEntries = await db
          .select({
            id: knowledgeBase.id,
            question: knowledgeBase.question,
            answer: knowledgeBase.answer,
          })
          .from(knowledgeBase)
          .where(isNull(knowledgeBase.embedding))
          .limit(50); // Process in batches of 50

        if (kbEntries.length === 0) {
          return {
            success: true,
            message: "All KB entries already have embeddings",
            affected: 0,
          };
        }

        // Generate embeddings for each entry
        const { generateEmbedding } = await import("@/lib/ai/embeddings");
        let generated = 0;

        for (const entry of kbEntries) {
          try {
            const textToEmbed = `${entry.question} ${entry.answer}`;
            const embedding = await generateEmbedding(textToEmbed);

            await db
              .update(knowledgeBase)
              .set({ embedding })
              .where(eq(knowledgeBase.id, entry.id));

            generated++;

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 200));
          } catch (error) {
            console.error(`Failed to generate embedding for KB entry ${entry.id}:`, error);
          }
        }

        return {
          success: true,
          message: `Generated embeddings for ${generated}/${kbEntries.length} KB entries`,
          affected: generated,
        };
      }

      case "sync-location-reviews": {
        // Get locations without reviews - only for connected accounts
        const locationsWithReviews = db
          .select({ locationId: reviews.locationId })
          .from(reviews)
          .groupBy(reviews.locationId);

        const locationsToSync = await db
          .select({
            id: locations.id,
            accountId: locations.accountId,
            accountStatus: googleAccounts.status,
          })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              notInArray(locations.id, locationsWithReviews),
              eq(googleAccounts.status, "connected")
            )
          );

        // Trigger review sync for each location with connected account
        for (const loc of locationsToSync) {
          await inngest.send({
            name: "app/sync.location_reviews",
            data: {
              locationId: loc.id,
              accountId: loc.accountId,
            },
          });
        }

        return {
          success: true,
          message: `Triggered review sync for ${locationsToSync.length} locations (skipped disconnected accounts)`,
          affected: locationsToSync.length,
        };
      }

      case "sync-stale-locations": {
        // Get stale locations (not synced in 7+ days) - only for connected accounts
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const staleLocations = await db
          .select({
            id: locations.id,
            accountId: locations.accountId,
            accountStatus: googleAccounts.status,
          })
          .from(locations)
          .innerJoin(googleAccounts, eq(locations.accountId, googleAccounts.id))
          .where(
            and(
              isNotNull(locations.lastSyncAt),
              lt(locations.lastSyncAt, sevenDaysAgo),
              eq(googleAccounts.status, "connected")
            )
          );

        // Trigger sync for each stale location with connected account
        for (const loc of staleLocations) {
          await inngest.send({
            name: "app/sync.location_reviews",
            data: {
              locationId: loc.id,
              accountId: loc.accountId,
            },
          });
        }

        return {
          success: true,
          message: `Triggered sync for ${staleLocations.length} stale locations (skipped disconnected accounts)`,
          affected: staleLocations.length,
        };
      }

      default:
        return {
          success: false,
          message: "Unknown action",
          affected: 0,
        };
    }
  }
);
