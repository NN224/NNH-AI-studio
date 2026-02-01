import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance Monitoring
  tracesSampleRate: 0.1, // 10% sampling to reduce costs and improve performance

  // Debug mode
  debug: false,

  // Environment
  environment: process.env.NODE_ENV,

  // Send ALL errors (including development for testing)
  beforeSend(event) {
    console.warn(
      "📤 Sending server error to Sentry:",
      event.exception?.values?.[0]?.value,
    );
    return event;
  },
});
