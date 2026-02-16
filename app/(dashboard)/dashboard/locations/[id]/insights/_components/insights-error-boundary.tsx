"use client";

// app/(dashboard)/dashboard/locations/[id]/insights/_components/insights-error-boundary.tsx
// Reusable error boundary for Insights page sections

import { Component, ReactNode } from "react";
import { AlertCircle, RefreshCw, Home } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { logError } from "@/lib/logger";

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
        fetch("/api/log-error", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            error: error.message,
            stack: error.stack,
            componentStack: errorInfo.componentStack,
            timestamp: new Date().toISOString(),
            context: `${sectionName}ErrorBoundary`,
            url: window.location.href,
            userAgent: navigator.userAgent,
          }),
        }).catch((reportError) => {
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

    // Get user-friendly error message
    const errorMessage = error?.message ?? "";
    const isNetworkError =
      errorMessage.toLowerCase().includes("network") ||
      errorMessage.toLowerCase().includes("fetch");
    const isTimeoutError = errorMessage.toLowerCase().includes("timeout");

    const displayMessage = isNetworkError
      ? "Unable to connect. Please check your internet connection."
      : isTimeoutError
        ? "The request took too long. Please try again."
        : errorMessage.trim() !== ""
          ? errorMessage
          : translations.errorDescription;

    return (
      <Card
        className="border-red-500/20 bg-red-950/5"
        data-testid="insights-error-boundary"
      >
        <CardContent className="flex flex-col items-center justify-center py-12 text-center">
          {/* Error Icon */}
          <div className="size-14 rounded-full bg-red-500/10 flex items-center justify-center mb-5">
            <AlertCircle className="size-7 text-red-500" />
          </div>

          {/* Error Title */}
          <h3 className="text-lg font-semibold mb-2 text-zinc-100">
            {translations.somethingWentWrong}
          </h3>

          {/* Error Description */}
          <p className="text-sm text-zinc-400 mb-6 max-w-md">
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
                className="gap-2 text-zinc-500"
              >
                <Home className="size-4" />
                {translations.goBack}
              </Button>
            )}
          </div>

          {/* Debug Info (only in development) */}
          {process.env.NODE_ENV === "development" && error !== null && (
            <details className="mt-6 w-full max-w-lg text-left">
              <summary className="text-xs text-zinc-600 cursor-pointer hover:text-zinc-400">
                Technical Details
              </summary>
              <pre className="mt-2 p-3 bg-zinc-900 rounded-lg text-xs text-red-400 overflow-auto max-h-40">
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

// ============================================================================
// Lightweight Error Display Component (for non-boundary errors)
// ============================================================================

interface ErrorDisplayProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  className?: string;
}

/**
 * ErrorDisplay - Simple error message component for inline errors
 *
 * Use this for errors that don't need a full error boundary,
 * like failed API calls within a component.
 */
export function ErrorDisplay({
  title = "Something went wrong",
  message = "An unexpected error occurred. Please try again.",
  onRetry,
  retryLabel = "Try Again",
  className,
}: ErrorDisplayProps): React.JSX.Element {
  return (
    <div
      className={`flex flex-col items-center justify-center py-8 text-center ${className ?? ""}`}
    >
      <div className="size-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
        <AlertCircle className="size-6 text-red-500" />
      </div>
      <h4 className="text-sm font-medium text-zinc-300 mb-1">{title}</h4>
      <p className="text-xs text-zinc-500 mb-4 max-w-xs">{message}</p>
      {onRetry !== undefined && (
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RefreshCw className="size-3.5" />
          {retryLabel}
        </Button>
      )}
    </div>
  );
}

// ============================================================================
// Loading State Components
// ============================================================================

interface LoadingSpinnerProps {
  size?: "sm" | "md" | "lg";
  label?: string;
  className?: string;
}

/**
 * LoadingSpinner - Centered loading indicator
 */
export function LoadingSpinner({
  size = "md",
  label,
  className,
}: LoadingSpinnerProps): React.JSX.Element {
  const sizeClasses = {
    sm: "size-4",
    md: "size-6",
    lg: "size-8",
  };

  return (
    <div
      className={`flex flex-col items-center justify-center py-8 ${className ?? ""}`}
      role="status"
      aria-label={label ?? "Loading..."}
    >
      <RefreshCw
        className={`${sizeClasses[size]} text-indigo-500 animate-spin`}
      />
      {label !== undefined && (
        <p className="text-xs text-zinc-500 mt-3">{label}</p>
      )}
    </div>
  );
}

// ============================================================================
// Empty State Component
// ============================================================================

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
  className?: string;
}

/**
 * EmptyState - Consistent empty state display
 */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: EmptyStateProps): React.JSX.Element {
  return (
    <div
      className={`flex flex-col items-center justify-center py-12 text-center ${className ?? ""}`}
    >
      {icon !== undefined && (
        <div className="size-14 rounded-full bg-zinc-800/50 flex items-center justify-center mb-4">
          {icon}
        </div>
      )}
      <h4 className="text-base font-medium text-zinc-300 mb-1.5">{title}</h4>
      {description !== undefined && (
        <p className="text-sm text-zinc-500 mb-5 max-w-md">{description}</p>
      )}
      {action !== undefined && (
        <Button onClick={action.onClick} size="sm">
          {action.label}
        </Button>
      )}
    </div>
  );
}
