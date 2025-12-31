import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";

// Initialize Redis client (uses UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN env vars)
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Check if rate limiting is enabled (has valid Redis config)
const isRateLimitEnabled = !!(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

/**
 * Rate limit configurations for different API types
 */
export const rateLimiters = {
  // Chat API: 30 requests per minute per user (AI calls are expensive)
  chat: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(30, "1 m"),
        analytics: true,
        prefix: "ratelimit:chat",
      })
    : null,

  // Semantic search: 60 requests per minute (uses embeddings)
  search: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(60, "1 m"),
        analytics: true,
        prefix: "ratelimit:search",
      })
    : null,

  // Public endpoints: 100 requests per minute per IP
  public: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(100, "1 m"),
        analytics: true,
        prefix: "ratelimit:public",
      })
    : null,

  // Strict: 10 requests per minute (for expensive operations)
  strict: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, "1 m"),
        analytics: true,
        prefix: "ratelimit:strict",
      })
    : null,
};

export type RateLimitType = keyof typeof rateLimiters;

interface RateLimitResult {
  success: boolean;
  limit: number;
  remaining: number;
  reset: number;
}

/**
 * Check rate limit for a given identifier
 * @param identifier - User ID, IP address, or other unique identifier
 * @param type - Type of rate limit to apply
 * @returns Rate limit result or null if rate limiting is disabled
 */
export async function checkRateLimit(
  identifier: string,
  type: RateLimitType = "public"
): Promise<RateLimitResult | null> {
  const limiter = rateLimiters[type];

  if (!limiter) {
    // Rate limiting disabled - allow all requests
    return null;
  }

  const result = await limiter.limit(identifier);

  return {
    success: result.success,
    limit: result.limit,
    remaining: result.remaining,
    reset: result.reset,
  };
}

/**
 * Apply rate limiting and return error response if limit exceeded
 * @param identifier - User ID, IP address, or other unique identifier
 * @param type - Type of rate limit to apply
 * @returns NextResponse if rate limited, null if allowed
 */
export async function applyRateLimit(
  identifier: string,
  type: RateLimitType = "public"
): Promise<NextResponse | null> {
  const result = await checkRateLimit(identifier, type);

  // Rate limiting disabled
  if (!result) {
    return null;
  }

  // Rate limit exceeded
  if (!result.success) {
    return NextResponse.json(
      {
        error: "Too many requests",
        message: "Rate limit exceeded. Please try again later.",
        retryAfter: Math.ceil((result.reset - Date.now()) / 1000),
      },
      {
        status: 429,
        headers: {
          "X-RateLimit-Limit": result.limit.toString(),
          "X-RateLimit-Remaining": "0",
          "X-RateLimit-Reset": result.reset.toString(),
          "Retry-After": Math.ceil(
            (result.reset - Date.now()) / 1000
          ).toString(),
        },
      }
    );
  }

  // Request allowed
  return null;
}

/**
 * Get client IP from request headers
 */
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  const realIp = request.headers.get("x-real-ip");

  if (forwarded) {
    return forwarded.split(",")[0].trim();
  }

  if (realIp) {
    return realIp;
  }

  return "anonymous";
}

/**
 * Create rate limit headers for successful requests
 */
export function createRateLimitHeaders(result: RateLimitResult): HeadersInit {
  return {
    "X-RateLimit-Limit": result.limit.toString(),
    "X-RateLimit-Remaining": result.remaining.toString(),
    "X-RateLimit-Reset": result.reset.toString(),
  };
}
