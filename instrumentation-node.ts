/**
 * SigNoz OpenTelemetry Instrumentation (Node.js runtime)
 *
 * This file initializes the OpenTelemetry SDK for server-side tracing and metrics.
 * SigNoz uses OpenTelemetry natively, so no proprietary SDK is needed.
 *
 * Traces, metrics, and logs are exported via OTLP to SigNoz.
 */
import { NodeSDK } from "@opentelemetry/sdk-node";
import { OTLPTraceExporter } from "@opentelemetry/exporter-trace-otlp-http";
import { OTLPMetricExporter } from "@opentelemetry/exporter-metrics-otlp-http";
import { getNodeAutoInstrumentations } from "@opentelemetry/auto-instrumentations-node";
import { resourceFromAttributes } from "@opentelemetry/resources";
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from "@opentelemetry/semantic-conventions";
import { PeriodicExportingMetricReader } from "@opentelemetry/sdk-metrics";

const signozEndpoint =
  process.env.SIGNOZ_ENDPOINT ?? "https://ingest.eu.signoz.cloud:443";
const signozToken = process.env.SIGNOZ_INGESTION_KEY ?? "";

const headers: Record<string, string> = {};
if (signozToken !== "") {
  headers["signoz-ingestion-key"] = signozToken;
}

const sdk = new NodeSDK({
  resource: resourceFromAttributes({
    [ATTR_SERVICE_NAME]: "nnh-ai-studio",
    [ATTR_SERVICE_VERSION]: process.env.npm_package_version ?? "1.0.0",
    "deployment.environment": process.env.NODE_ENV ?? "development",
  }),
  traceExporter: new OTLPTraceExporter({
    url: `${signozEndpoint}/v1/traces`,
    headers,
  }),
  metricReader: new PeriodicExportingMetricReader({
    exporter: new OTLPMetricExporter({
      url: `${signozEndpoint}/v1/metrics`,
      headers,
    }),
    exportIntervalMillis: 60_000,
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      "@opentelemetry/instrumentation-http": { enabled: true },
      "@opentelemetry/instrumentation-fs": { enabled: false },
    }),
  ],
});

sdk.start();

process.on("SIGTERM", () => {
  sdk.shutdown().catch((err: unknown) =>
    // eslint-disable-next-line no-console
    console.error("Error shutting down OpenTelemetry SDK", err),
  );
});
