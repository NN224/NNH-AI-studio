"use client";

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Home, RefreshCw, AlertTriangle } from "lucide-react";
import Image from "next/image";
import { logError } from "@/lib/logger";

/**
 * Parse ZodError messages from raw error
 * Handles both Zod 3 and Zod 4 error formats
 */
function parseZodErrorMessages(error: Error): string[] | null {
  // Try to parse JSON array from error message (Zod errors)
  try {
    const message = error.message;
    if (message.startsWith("[") && message.includes('"message"')) {
      const issues = JSON.parse(message) as Array<{
        message?: string;
        path?: string[];
      }>;
      if (Array.isArray(issues)) {
        return issues
          .map((issue) => {
            const fieldPath = issue.path?.join(".") ?? "";
            const msg = issue.message ?? "Invalid value";
            return fieldPath ? `${fieldPath}: ${msg}` : msg;
          })
          .filter(Boolean);
      }
    }
  } catch {
    // Not a JSON error, continue with normal handling
  }

  // Check for ZodError by name
  if (error.name === "ZodError" && "issues" in error) {
    const zodError = error as Error & {
      issues: Array<{ message: string; path: string[] }>;
    };
    return zodError.issues.map((issue) => {
      const fieldPath = issue.path?.join(".") ?? "";
      const msg = issue.message ?? "Invalid value";
      return fieldPath ? `${fieldPath}: ${msg}` : msg;
    });
  }

  return null;
}

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}): React.ReactElement {
  const t = useTranslations("errors");

  useEffect(() => {
    // Always log the full error for debugging (goes to Sentry in production)
    logError("Application error", error);
  }, [error]);

  // Check if this is a ZodError and parse validation messages
  const zodMessages = useMemo(() => parseZodErrorMessages(error), [error]);
  const isValidationError = zodMessages !== null && zodMessages.length > 0;

  // Security: Sanitize error messages in production
  const isProduction = process.env.NODE_ENV === "production";
  const displayMessage = isProduction
    ? isValidationError
      ? t("validation_error")
      : t("system_error_occurred")
    : isValidationError
      ? null // We'll show individual messages instead
      : error.message;

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-2xl w-full text-center space-y-8">
        {/* Logo */}
        <div className="flex justify-center">
          <Image
            src="/nnh-logo.png"
            alt="NNH AI Studio"
            width={64}
            height={64}
            className="opacity-80"
          />
        </div>

        {/* Error Content */}
        <Card className="border border-destructive/30 glass-strong">
          <CardHeader className="space-y-4">
            <div className="mx-auto w-16 h-16 rounded-full bg-destructive/20 flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-destructive" />
            </div>
            <CardTitle className="text-2xl font-bold text-foreground">
              {t("something_went_wrong")}
            </CardTitle>
            <CardDescription className="text-muted-foreground">
              {t("unexpected_error")}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Validation errors - show individual messages */}
            {isValidationError && zodMessages !== null && !isProduction && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30">
                <p className="text-sm text-destructive font-medium mb-2">
                  {t("validation_errors_title")}
                </p>
                <ul className="space-y-1">
                  {zodMessages.map((msg, index) => (
                    <li
                      key={index}
                      className="text-sm text-destructive flex items-start gap-2"
                    >
                      <span className="shrink-0 mt-1.5 w-1.5 h-1.5 rounded-full bg-destructive" />
                      <span>{msg}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {/* Generic error message */}
            {(displayMessage ?? "").trim() !== "" && (
              <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/30">
                <p className="text-sm text-destructive font-medium">
                  {displayMessage}
                </p>
                {(error.digest ?? "").trim() !== "" && (
                  <p className="text-xs text-muted-foreground mt-1">
                    {t("error_id", { id: error.digest ?? "" })}
                  </p>
                )}
              </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Button
                onClick={reset}
                size="lg"
                className="gap-2 gradient-orange"
              >
                <RefreshCw className="w-5 h-5" />
                {t("try_again")}
              </Button>
              <Button asChild variant="outline" size="lg" className="gap-2">
                <Link href="/">
                  <Home className="w-5 h-5" />
                  {t("go_to_home")}
                </Link>
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
