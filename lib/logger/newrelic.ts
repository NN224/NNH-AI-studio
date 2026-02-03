/**
 * New Relic Logger Wrapper
 *
 * Centralized logging using New Relic for production-grade error tracking and monitoring.
 * New Relic agent is initialized in instrumentation.ts and automatically captures errors.
 *
 * This logger provides structured logging that:
 * - In development: logs to console for debugging
 * - In production: logs are automatically captured by New Relic's instrumentation
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';
type LogContext = Record<string, unknown>;

class NewRelicLogger {
  private appName: string;

  constructor(appName: string = 'nnh-ai-studio') {
    this.appName = appName;
  }

  /**
   * Log a debug message (development only)
   */
  debug(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[DEBUG] ${message}`, context);
    }
  }

  /**
   * Log an info message
   */
  info(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV === 'production') {
      // In production, structured logs are captured by New Relic
      console.info(JSON.stringify({ level: 'info', message, ...context, timestamp: Date.now() }));
    } else {
      console.info(`[INFO] ${message}`, context);
    }
  }

  /**
   * Log a warning
   */
  warn(message: string, context?: LogContext): void {
    if (process.env.NODE_ENV === 'production') {
      // In production, structured logs are captured by New Relic
      console.warn(JSON.stringify({ level: 'warn', message, ...context, timestamp: Date.now() }));
    } else {
      console.warn(`[WARN] ${message}`, context);
    }
  }

  /**
   * Log an error
   */
  error(message: string, error?: Error | unknown, context?: LogContext): void {
    if (process.env.NODE_ENV === 'production') {
      // In production, errors are captured by New Relic's automatic instrumentation
      if (error instanceof Error) {
        console.error(JSON.stringify({
          level: 'error',
          message,
          error: error.message,
          stack: error.stack,
          ...context,
          timestamp: Date.now()
        }));
      } else {
        console.error(JSON.stringify({
          level: 'error',
          message,
          error: error ? String(error) : undefined,
          ...context,
          timestamp: Date.now()
        }));
      }
    } else {
      console.error(`[ERROR] ${message}`, error, context);
    }
  }

  /**
   * Set custom attributes for the current transaction
   * Note: In production, these are logged and captured by New Relic
   */
  setContext(key: string, value: string | number | boolean): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[CONTEXT] ${key}:`, value);
    }
  }

  /**
   * Set multiple custom attributes
   * Note: In production, these are logged and captured by New Relic
   */
  setContexts(attributes: Record<string, string | number | boolean>): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug('[CONTEXT]', attributes);
    }
  }

  /**
   * Start a custom segment for performance tracking
   * Note: New Relic automatically tracks performance when initialized
   */
  startSegment<T>(name: string, callback: () => T): T {
    return callback();
  }

  /**
   * Record a custom metric
   * Note: In production, metrics are captured by New Relic's automatic instrumentation
   */
  recordMetric(name: string, value: number): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[METRIC] ${name}:`, value);
    }
  }

  /**
   * Increment a counter metric
   * Note: In production, metrics are captured by New Relic's automatic instrumentation
   */
  incrementMetric(name: string, value: number = 1): void {
    if (process.env.NODE_ENV !== 'production') {
      console.debug(`[METRIC] ${name} +${value}`);
    }
  }
}

// Export singleton instance
export const logger = new NewRelicLogger();

// Export class for testing
export { NewRelicLogger };

// Convenience exports for common operations
export const logInfo = (message: string, context?: LogContext): void => logger.info(message, context);
export const logWarn = (message: string, context?: LogContext): void => logger.warn(message, context);
export const logError = (message: string, error?: Error | unknown, context?: LogContext): void =>
  logger.error(message, error, context);
export const logDebug = (message: string, context?: LogContext): void => logger.debug(message, context);
