"use client";

import { Component, ReactNode } from "react";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useTranslations } from "next-intl";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallback?: ReactNode;
  onReset?: () => void;
  // Translation strings (passed from wrapper)
  translations?: {
    somethingWentWrong: string;
    unexpectedError: string;
    tryAgain: string;
  };
}

interface State {
  hasError: boolean;
  error: Error | null;
}

// Default English strings for fallback
const DEFAULT_TRANSLATIONS = {
  somethingWentWrong: "Something went wrong",
  unexpectedError: "An unexpected error occurred",
  tryAgain: "Try again",
};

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

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    // Log error for debugging
    console.error("[OverviewErrorBoundary] Caught error:", error, errorInfo);
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
    this.props.onReset?.();
  };

  render() {
    const translations = this.props.translations || DEFAULT_TRANSLATIONS;

    if (this.state.hasError) {
      if (this.props.fallback) {
        return this.props.fallback;
      }

      return (
        <Card className="border-red-500/20 bg-red-950/10">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <div className="size-12 rounded-full bg-red-500/10 flex items-center justify-center mb-4">
              <AlertCircle className="size-6 text-red-500" />
            </div>
            <h3 className="text-lg font-semibold mb-2">
              {translations.somethingWentWrong}
            </h3>
            <p className="text-sm text-muted-foreground mb-4 max-w-md">
              {this.state.error?.message || translations.unexpectedError}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={this.handleReset}
              className="gap-2"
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
}: Omit<ErrorBoundaryProps, "translations">) {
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
