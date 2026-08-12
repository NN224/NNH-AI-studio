import { Ratelimit } from "@upstash/ratelimit";
import { Redis } from "@upstash/redis";
import { NextResponse } from "next/server";
import { logError } from "@/lib/logger";

// Initialize Redis client (uses UPSTASH_REDIS_REST_URL and UPSTASH_REDIS_REST_TOKEN env vars)
const redis = new Redis({
  url: process.env.UPSTASH_REDIS_REST_URL!,
  token: process.env.UPSTASH_REDIS_REST_TOKEN!,
});

// Check if rate limiting is enabled (has valid Redis config)
const redisUrl = process.env.UPSTASH_REDIS_REST_URL;
const redisToken = process.env.UPSTASH_REDIS_REST_TOKEN;
const isRateLimitEnabled = Boolean(
  redisUrl !== undefined &&
  redisUrl !== null &&
  redisUrl !== "" &&
  redisToken !== undefined &&
  redisToken !== null &&
  redisToken !== "",
);

/**
 * Rate limit configurations for different API types
 */
const rateLimiters = {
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

  // Auth: 5 requests per 15 minutes (password reset, etc.)
  // This prevents spam attacks on password reset emails
  auth: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(5, "15 m"),
        analytics: true,
        prefix: "ratelimit:auth",
      })
    : null,

  // Login: 10 attempts per 15 minutes (brute force protection)
  login: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(10, "15 m"),
        analytics: true,
        prefix: "ratelimit:login",
      })
    : null,

  // Widget chat: 15 requests per minute per IP (public chatbot)
  widget: isRateLimitEnabled
    ? new Ratelimit({
        redis,
        limiter: Ratelimit.slidingWindow(15, "1 m"),
        analytics: true,
        prefix: "ratelimit:widget",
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
 *
 * Fails OPEN. Rate limiting is abuse protection layered on top of auth, not
 * auth itself — if the Redis backing it is unreachable, the correct outcome is
 * a degraded guarantee, not a dead site. This is not hypothetical: the
 * configured Upstash instance was deleted at some point and now returns
 * NXDOMAIN, and because this function let the error propagate it was taking
 * down sign-in, sign-up, the assistant, the public widget and the embeddings
 * endpoint with it. Every caller is already behind either an auth check or a
 * validating schema.
 *
 * @param identifier - User ID, IP address, or other unique identifier
 * @param type - Type of rate limit to apply
 * @returns Rate limit result, or null if rate limiting is disabled or unreachable
 */
async function checkRateLimit(
  identifier: string,
  type: RateLimitType = "public",
): Promise<RateLimitResult | null> {
  const limiter = rateLimiters[type];

  if (!limiter) {
    // Rate limiting disabled - allow all requests
    return null;
  }

  try {
    const result = await limiter.limit(identifier);

    return {
      success: result.success,
      limit: result.limit,
      remaining: result.remaining,
      reset: result.reset,
    };
  } catch (error) {
    logError("[RateLimit] Backend unreachable, allowing request", error, {
      type,
    });
    return null;
  }
}

/**
 * Apply rate limiting and return error response if limit exceeded
 * @param identifier - User ID, IP address, or other unique identifier
 * @param type - Type of rate limit to apply
 * @returns NextResponse if rate limited, null if allowed
 */
export async function applyRateLimit(
  identifier: string,
  type: RateLimitType = "public",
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
            (result.reset - Date.now()) / 1000,
          ).toString(),
        },
      },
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

  if (forwarded !== undefined && forwarded !== null && forwarded !== "") {
    return forwarded.split(",")[0].trim();
  }

  if (realIp !== undefined && realIp !== null && realIp !== "") {
    return realIp;
  }

  return "anonymous";
}

/**
 * Check rate limit for Server Actions
 * Throws an error if rate limit is exceeded
 * @param identifier - User ID, IP address, email, or other unique identifier
 * @param type - Type of rate limit to apply
 * @throws Error if rate limit is exceeded
 */
export async function checkRateLimitOrThrow(
  identifier: string,
  type: RateLimitType = "public",
): Promise<void> {
  const result = await checkRateLimit(identifier, type);

  // Rate limiting disabled
  if (!result) {
    return;
  }

  // Rate limit exceeded
  if (!result.success) {
    const retryAfter = Math.ceil((result.reset - Date.now()) / 1000);
    const minutes = Math.ceil(retryAfter / 60);
    throw new Error(
      `Too many requests. Please try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`,
    );
  }
}
