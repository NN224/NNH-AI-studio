// lib/logger.ts
/**
 * Structured Logger
 *
 * A lightweight structured logging utility for server-side operations.
 * Outputs JSON in production for log aggregation tools (e.g., Vercel, SigNoz).
 * Outputs formatted logs in development for readability.
 *
 * @example
 * ```ts
 * import { logger } from "@/lib/logger";
 *
 * logger.info({ action: "syncLocation", locationId: "123" });
 * logger.error({ action: "approveReviewDraft", error: "Not found", requestId });
 * ```
 */

type LogLevel = "debug" | "info" | "warn" | "error";

interface LogContext {
  action?: string;
  requestId?: string;
  userId?: string;
  locationId?: string;
  draftId?: string;
  postId?: string;
  error?: string;
  stack?: string;
  duration?: number;
  [key: string]: unknown;
}

const LOG_LEVELS: Record<LogLevel, number> = {
  debug: 0,
  info: 1,
  warn: 2,
  error: 3,
};

// Minimum log level based on environment
const MIN_LEVEL: LogLevel =
  process.env.NODE_ENV === "production" ? "info" : "debug";

function writeToOutput(
  stream: "stdout" | "stderr",
  output: string,
  level: LogLevel | "info" | "warn" | "error",
): void {
  const writer =
    stream === "stdout" ? process.stdout?.write : process.stderr?.write;

  if (typeof writer === "function") {
    writer.call(
      stream === "stdout" ? process.stdout : process.stderr,
      `${output}\n`,
    );
    return;
  }

  if (level === "error") {
    // eslint-disable-next-line no-console
    console.error(output);
    return;
  }

  // eslint-disable-next-line no-console
  console.warn(output);
}

function shouldLog(level: LogLevel): boolean {
  return LOG_LEVELS[level] >= LOG_LEVELS[MIN_LEVEL];
}

function formatLog(level: LogLevel, context: LogContext): string {
  const timestamp = new Date().toISOString();
  const logEntry = {
    timestamp,
    level,
    ...context,
  };

  // JSON output in production for log aggregation
  if (process.env.NODE_ENV === "production") {
    return JSON.stringify(logEntry);
  }

  // Formatted output in development
  const levelColors: Record<LogLevel, string> = {
    debug: "\x1b[36m", // Cyan
    info: "\x1b[32m", // Green
    warn: "\x1b[33m", // Yellow
    error: "\x1b[31m", // Red
  };
  const reset = "\x1b[0m";
  const color = levelColors[level];

  const action = (context.action ?? "") !== "" ? `[${context.action}]` : "";
  const requestId =
    (context.requestId ?? "") !== ""
      ? `(${(context.requestId ?? "").slice(0, 8)})`
      : "";

  // Extract main fields for the prefix
  const { action: _, requestId: __, error, stack, ...rest } = context;
  const details = Object.keys(rest).length > 0 ? JSON.stringify(rest) : "";

  let output =
    `${color}${level.toUpperCase()}${reset} ${action} ${requestId}`.trim();
  if ((error ?? "") !== "") output += ` - ${error}`;
  if ((details ?? "") !== "") output += ` ${details}`;
  if ((stack ?? "") !== "" && level === "error") output += `\n${stack}`;

  return output;
}

function log(level: LogLevel, context: LogContext): void {
  if (!shouldLog(level)) return;

  const formatted = formatLog(level, context);

  switch (level) {
    case "debug":
    case "info":
      writeToOutput("stdout", formatted, level);
      break;
    case "warn":
      writeToOutput("stderr", formatted, level);
      break;
    case "error":
      writeToOutput("stderr", formatted, level);
      break;
  }
}

export const logger = {
  debug: (context: LogContext): void => log("debug", context),
  info: (context: LogContext): void => log("info", context),
  warn: (context: LogContext): void => log("warn", context),
  error: (context: LogContext): void => log("error", context),
};

// Convenience exports for common operations (used across 150+ files)
type SimpleLogContext = Record<string, unknown>;

export const logInfo = (message: string, context?: SimpleLogContext): void => {
  const output =
    process.env.NODE_ENV === "production"
      ? JSON.stringify({
          level: "info",
          message,
          ...context,
          timestamp: Date.now(),
        })
      : `[INFO] ${message} ${context !== undefined ? JSON.stringify(context) : ""}`.trim();
  writeToOutput("stdout", output, "info");
};

export const logWarn = (message: string, context?: SimpleLogContext): void => {
  const output =
    process.env.NODE_ENV === "production"
      ? JSON.stringify({
          level: "warn",
          message,
          ...context,
          timestamp: Date.now(),
        })
      : `[WARN] ${message} ${context !== undefined ? JSON.stringify(context) : ""}`.trim();
  writeToOutput("stderr", output, "warn");
};

export const logError = (
  message: string,
  error?: Error | unknown,
  context?: SimpleLogContext,
): void => {
  let output: string;
  if (process.env.NODE_ENV === "production") {
    output =
      error instanceof Error
        ? JSON.stringify({
            level: "error",
            message,
            error: error.message,
            stack: error.stack,
            ...context,
            timestamp: Date.now(),
          })
        : JSON.stringify({
            level: "error",
            message,
            error: error !== undefined ? String(error) : undefined,
            ...context,
            timestamp: Date.now(),
          });
  } else {
    output =
      `[ERROR] ${message} ${error !== undefined ? String(error) : ""} ${context !== undefined ? JSON.stringify(context) : ""}`.trim();
  }
  writeToOutput("stderr", output, "error");
};
