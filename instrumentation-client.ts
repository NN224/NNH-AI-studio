import * as Sentry from "@sentry/nextjs";

Sentry.init({
  dsn: "https://a480fb71e549c5af533f9f0150bdc7a4@o4510397720690688.ingest.de.sentry.io/4510622524047440",
  sendDefaultPii: true,
  tracesSampleRate: process.env.NODE_ENV === "development" ? 1.0 : 0.1,
  enableLogs: true,
  integrations: [
    Sentry.consoleLoggingIntegration({ levels: ["error", "warn"] }),
  ],
});

// Required for Sentry to instrument Next.js client-side navigations
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
