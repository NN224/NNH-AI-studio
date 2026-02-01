import * as Sentry from "@sentry/nextjs";

const TRACES_SAMPLE_RATE = 0.1;

Sentry.init({
  dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,

  // Performance Monitoring
  tracesSampleRate: TRACES_SAMPLE_RATE, // 10% sampling to reduce costs and improve performance

  // Debug mode
  debug: process.env.NODE_ENV === "development",

  // Environment
  environment: process.env.NODE_ENV,
});
