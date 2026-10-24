"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-error-boundary.tsx
// Reusable error boundary for Insights page sections

import { Component, ReactNode } from "react";
import { AlertCircle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { logError } from "@/lib/logger";
import { logClientErrorAction } from "@/app/actions/log-client-error";

// ============================================================================
// Types
// ============================================================================

interface InsightsErrorBoundaryProps {
  children: ReactNode;
  /** Optional custom fallback UI */
  fallback?: ReactNode;
  /** Callback when user clicks retry */
  onReset?: () => void;
  /** Section name for error logging */
  sectionName?: string;
  /** Translation strings */
  translations: {
    somethingWentWrong: string;
    errorDescription: string;
    tryAgain: string;
    requestTimeout: string;
    goBack?: string;
  };
}

interface State {
  hasError: boolean;
  error: Error | null;
  errorInfo: React.ErrorInfo | null;
}

// ============================================================================
// Error Boundary Class Component
// ============================================================================

class InsightsErrorBoundaryClass extends Component<
  InsightsErrorBoundaryProps,
  State
> {
  constructor(props: InsightsErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null, errorInfo: null };
  }

  static getDerivedStateFromError(error: Error): Partial<State> {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    const sectionName = this.props.sectionName ?? "InsightsSection";

    // Log to console
    logError(`[${sectionName}ErrorBoundary] Caught error:`, error, {
      componentStack: errorInfo.componentStack,
    });

    // Store error info for display
    this.setState({ errorInfo });

    // Report to error logging service (non-blocking)
    this.reportError(error, errorInfo, sectionName);
  }

  private reportError(
    error: Error,
    errorInfo: React.ErrorInfo,
    sectionName: string,
  ): void {
    try {
      if (typeof window !== "undefined") {
        void logClientErrorAction({
          error: error.message,
          stack: error.stack,
          componentStack: errorInfo.componentStack ?? undefined,
          timestamp: new Date().toISOString(),
          context: `${sectionName}ErrorBoundary`,
          url: window.location.href,
          userAgent: navigator.userAgent,
        }).catch((reportError: unknown) => {
          logError(
            `[${sectionName}ErrorBoundary] Failed to report error:`,
            reportError,
          );
        });
      }
    } catch (reportError) {
      logError(
        `[${sectionName}ErrorBoundary] Failed to report error:`,
        reportError,
      );
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null, errorInfo: null });
    this.props.onReset?.();
  };

  handleReload = (): void => {
    window.location.reload();
  };

  render(): ReactNode {
    const { translations, fallback, children } = this.props;
    const { hasError, error } = this.state;

    if (!hasError) {
      return children;
    }

    // Use custom fallback if provided
    if (fallback !== null && fallback !== undefined) {
      return fallback;
    }

    // Raw messages are developer text; show a translated line for the known shapes.
    const errorMessage = error?.message ?? "";
    const lower = errorMessage.toLowerCase();
    const isNetworkError = lower.includes("network") || lower.includes("fetch");
    const isTimeoutError = lower.includes("timeout");

    const displayMessage = isTimeoutError
      ? translations.requestTimeout
      : isNetworkError || errorMessage.trim() === ""
        ? translations.errorDescription
        : errorMessage;

    return (
      <Card data-testid="insights-error-boundary">
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          {/* Error Icon */}
          <div className="size-14 rounded-full bg-danger-bg/10 flex items-center justify-center mb-5">
            <AlertCircle className="size-7 text-danger" />
          </div>

          {/* Error Title */}
          <h3 className="text-lg font-semibold mb-2 text-foreground">
            {translations.somethingWentWrong}
          </h3>

          {/* Error Description */}
          <p className="text-sm text-muted-foreground mb-6 max-w-md">
            {displayMessage}
          </p>

          {/* Action Buttons */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleReset}
              className="gap-2"
              data-testid="error-retry-button"
            >
              <RefreshCw className="size-4" />
              {translations.tryAgain}
            </Button>

            {translations.goBack !== undefined && (
              <Button
                variant="ghost"
                size="sm"
                onClick={this.handleReload}
                className="gap-2"
              >
                <Home className="size-4" />
                {translations.goBack}
              </Button>
            )}
          </div>

          {/* Debug Info (only in development) */}
          {process.env.NODE_ENV === "development" && error !== null && (
            <details className="mt-6 w-full max-w-lg text-start">
              <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                Technical Details
              </summary>
              <pre className="mt-2 p-3 bg-muted rounded-lg text-xs text-danger overflow-auto max-h-40">
                {error.stack ?? error.message}
              </pre>
            </details>
          )}
        </CardContent>
      </Card>
    );
  }
}

// ============================================================================
// Functional Wrapper
// ============================================================================

/**
 * InsightsErrorBoundary - Catches errors in Insights page sections
 *
 * Provides a user-friendly error UI with retry functionality.
 * Reports errors to the logging service for monitoring.
 *
 * @example
 * ```tsx
 * <InsightsErrorBoundary
 *   sectionName="RankTracking"
 *   translations={{
 *     somethingWentWrong: t("something_went_wrong"),
 *     errorDescription: t("unexpected_error"),
 *     tryAgain: t("try_again"),
 *   }}
 *   onReset={() => refetch()}
 * >
 *   <RankTrackingSection />
 * </InsightsErrorBoundary>
 * ```
 */
export function InsightsErrorBoundary({
  children,
  fallback,
  onReset,
  sectionName,
  translations,
}: InsightsErrorBoundaryProps): React.JSX.Element {
  return (
    <InsightsErrorBoundaryClass
      fallback={fallback}
      onReset={onReset}
      sectionName={sectionName}
      translations={translations}
    >
      {children}
    </InsightsErrorBoundaryClass>
  );
}
