import * as Sentry from "@sentry/nextjs";

export async function register() {
  // Initialize New Relic (Node.js runtime only)
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // New Relic must be loaded first for instrumentation
    if (process.env.NEW_RELIC_LICENSE_KEY) {
      await import("newrelic");
    }
    await import("./sentry.server.config");
  }
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

export const onRequestError = Sentry.captureRequestError;
