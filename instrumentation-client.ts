import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance Monitoring
  tracesSampleRate: 1.0,

  // Session Replay
  replaysSessionSampleRate: 0.1,
  replaysOnErrorSampleRate: 1.0,

  // Debug mode
  debug: false,

  // Environment
  environment: process.env.NODE_ENV,

  // Send ALL errors (including development for testing)
  beforeSend(event, hint) {
    // Filter out specific non-critical errors
    const error = hint.originalException as Error;
    if (error?.message?.includes("ResizeObserver")) {
      return null;
    }

    console.warn(
      "📤 Sending error to Sentry:",
      event.exception?.values?.[0]?.value,
    );
    return event;
  },

  // Integrations
  integrations: [
    Sentry.replayIntegration({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],
});
