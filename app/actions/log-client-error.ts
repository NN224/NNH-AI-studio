"use server";

/**
 * Client-side error sink.
 *
 * Dashboard error boundaries call this when a React tree crashes. Server-side
 * failures reach SigNoz through OpenTelemetry in instrumentation-node.ts, but
 * the browser has no such path — without this, a crash in the UI is only ever
 * visible in the user's own console.
 *
 * Public on purpose: a crash can happen before or during auth, and losing
 * exactly those reports would defeat the point. Abuse is bounded by the public
 * rate limiter and by the field caps below.
 */

import { z } from "zod";
import { createPublicAction } from "@/lib/safe-action";
import { checkRateLimitOrThrow, getClientIp } from "@/lib/rate-limit";
import { logError } from "@/lib/logger";
import { headers } from "next/headers";

/** Long enough to keep a useful stack, short enough to bound a hostile body. */
const MAX_STACK_CHARS = 8000;
const MAX_MESSAGE_CHARS = 1000;
const MAX_URL_CHARS = 2000;

const logClientErrorSchema = z.object({
  error: z.string().min(1).max(MAX_MESSAGE_CHARS),
  stack: z.string().max(MAX_STACK_CHARS).optional(),
  componentStack: z.string().max(MAX_STACK_CHARS).optional(),
  timestamp: z.string().max(64).optional(),
  context: z.string().max(200).optional(),
  url: z.string().max(MAX_URL_CHARS).optional(),
  userAgent: z.string().max(500).optional(),
});

export const logClientErrorAction = createPublicAction(
  logClientErrorSchema,
  async (input) => {
    const headerList = await headers();
    const ip = getClientIp(
      new Request("http://internal", { headers: headerList }),
    );
    await checkRateLimitOrThrow(ip, "public");

    // Goes to stdout, which OpenTelemetry ships to SigNoz alongside server errors.
    logError(
      `[ClientError] ${input.context ?? "unknown"}: ${input.error}`,
      undefined,
      {
        stack: input.stack,
        componentStack: input.componentStack,
        url: input.url,
        userAgent: input.userAgent,
        reportedAt: input.timestamp,
      },
    );

    return { received: true };
  },
);
