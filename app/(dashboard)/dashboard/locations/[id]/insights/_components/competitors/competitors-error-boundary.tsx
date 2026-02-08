"use client";

import { Component, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { logError } from "@/lib/logger/newrelic";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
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
 * Error Boundary Class Component for Competitors Section
 *
 * Catches errors in CompetitorsSection child components and displays a fallback UI
 * for API failures, AI timeouts, and missing data instead of crashing the page.
 */
class CompetitorsSectionErrorBoundaryClass extends Component<
  ErrorBoundaryProps,
  State
> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
    logError("[CompetitorsSectionErrorBoundary] Caught error:", error, {
      componentStack: errorInfo.componentStack,
    });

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
            context: "CompetitorsSectionErrorBoundary",
          }),
        }).catch((reportError) => {
          logError(
            "[CompetitorsSectionErrorBoundary] Failed to report error:",
            reportError,
          );
        });
      }
    } catch (reportError) {
      logError(
        "[CompetitorsSectionErrorBoundary] Failed to report error:",
        reportError,
      );
    }
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render(): ReactNode {
    const { translations, fallback } = this.props;
    const errorMessage = this.state.error?.message ?? "";
    const displayError =
      errorMessage.trim() !== "" ? errorMessage : translations.unexpectedError;

    if (this.state.hasError) {
      if (fallback !== null && fallback !== undefined) {
        return fallback;
      }

      return (
        <Card
          className="border-red-500/20 bg-red-950/10"
          data-testid="competitors-error-boundary"
        >
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <div className="size-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <AlertCircle className="size-6 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {translations.somethingWentWrong}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              {displayError}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleReset}
              className="gap-2"
              data-testid="competitors-error-retry"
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
 * Competitors Section Error Boundary with translations
 *
 * Wrapper component that provides translations to the class-based error boundary.
 */
export function CompetitorsSectionErrorBoundary({
  children,
  fallback,
  onReset,
  translations,
}: ErrorBoundaryProps): React.JSX.Element {
  return (
    <CompetitorsSectionErrorBoundaryClass
      fallback={fallback}
      onReset={onReset}
      translations={translations}
    >
      {children}
    </CompetitorsSectionErrorBoundaryClass>
  );
}
