"use client";

import { Component, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "next-intl";
import { logError } from '@/lib/logger/newrelic';

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  // Translation strings (passed from wrapper)
  translations: {
    somethingWentWrong: string;
    unexpectedError: string;
    tryAgain: string;
  };
}

interface State {
  hasError: boolean;
  error: Error | null;
}

/**
 * Error Boundary Class Component
 *
 * Catches errors in child components and displays a fallback UI
 * instead of crashing the entire page.
 */
class ErrorBoundaryClass extends Component<ErrorBoundaryProps, State> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    // Log to console for local debugging
    logError("[OverviewErrorBoundary] Caught error:", error, {
      componentStack: errorInfo.componentStack,
    });

    // Report to error monitoring service
    // In a real app, this would be Sentry.captureException or similar
    try {
      // Send error to monitoring API
      // Example: reportErrorToMonitoring(error, errorInfo)

      // For now, log structured error for production monitoring
      if (typeof window !== "undefined") {
        // Client-side error reporting
        fetch("/api/log-error", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            error: error.message,
            stack: error.stack,
            componentStack: errorInfo.componentStack,
            timestamp: new Date().toISOString(),
            context: "OverviewErrorBoundary",
          }),
        }).catch((reportError) => {
          // Fail silently if error reporting fails
          logError(
            "[OverviewErrorBoundary] Failed to report error:",
            reportError,
          );
        });
      }
    } catch (reportError) {
      // Ensure error reporting never crashes the app
      logError(
        "[OverviewErrorBoundary] Failed to report error:",
        reportError,
      );
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    const translations = this.props.translations;
    const errorMessage = this.state.error?.message;
    const displayMessage =
      errorMessage !== undefined && errorMessage !== ""
        ? errorMessage
        : translations.unexpectedError;

    if (this.state.hasError) {
      if (this.props.fallback !== undefined) {
        return this.props.fallback;
      }

      return (
        <Card
          className="border-red-500/20 bg-red-950/10"
          data-testid="overview-error-boundary"
        >
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <div className="size-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <AlertCircle className="size-6 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {translations.somethingWentWrong}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              {displayMessage}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleReset}
              className="gap-2"
              data-testid="overview-error-retry"
            >
              <RefreshCw className="size-4" />
              {translations.tryAgain}
            </Button>
          </CardContent>
        </Card>
      );
    }

    return this.props.children;
  }
}

/**
 * Overview Error Boundary with i18n support
 *
 * Wrapper component that provides translations to the class-based error boundary.
 */
export function OverviewErrorBoundary({
  children,
  fallback,
  onReset,
}: Omit<ErrorBoundaryProps, "translations">): JSX.Element {
  const t = useTranslations("common");

  const translations = {
    somethingWentWrong: t("something_went_wrong"),
    unexpectedError: t("unexpected_error"),
    tryAgain: t("try_again"),
  };

  return (
    <ErrorBoundaryClass
      fallback={fallback}
      onReset={onReset}
      translations={translations}
    >
      {children}
    </ErrorBoundaryClass>
  );
}
