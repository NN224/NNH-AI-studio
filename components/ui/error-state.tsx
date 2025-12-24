"use client";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  AlertTriangle,
  RefreshCw,
  Wifi,
  WifiOff,
  Lock,
  MapPinOff,
  ServerCrash,
  Clock,
  LucideIcon,
} from "lucide-react";

export type ErrorType =
  | "network"
  | "authentication"
  | "quota"
  | "not-found"
  | "server"
  | "timeout"
  | "location-access"
  | "generic";

export interface ErrorStateProps {
  type?: ErrorType;
  title?: string;
  message?: string;
  error?: Error;
  onRetry?: () => void;
  retryLabel?: string;
  showDetails?: boolean;
  className?: string;
  size?: "sm" | "md" | "lg";
  variant?: "card" | "inline" | "full";
}

const ERROR_CONFIG: Record<
  ErrorType,
  {
    icon: LucideIcon;
    title: string;
    message: string;
    color: string;
  }
> = {
  network: {
    icon: WifiOff,
    title: "Connection Lost",
    message:
      "Unable to connect to the server. Please check your internet connection.",
    color: "text-orange-500",
  },
  authentication: {
    icon: Lock,
    title: "Authentication Error",
    message: "Your session has expired. Please log in again.",
    color: "text-red-500",
  },
  quota: {
    icon: AlertTriangle,
    title: "Service Limit Reached",
    message:
      "Google Places API quota exceeded. The data will be available again in 24 hours or you can upgrade your plan.",
    color: "text-yellow-500",
  },
  "not-found": {
    icon: MapPinOff,
    title: "No Data Found",
    message: "The requested data could not be found.",
    color: "text-gray-500",
  },
  server: {
    icon: ServerCrash,
    title: "Server Error",
    message: "Something went wrong on our end. Please try again later.",
    color: "text-red-500",
  },
  timeout: {
    icon: Clock,
    title: "Request Timeout",
    message: "The request took too long to complete. Please try again.",
    color: "text-orange-500",
  },
  "location-access": {
    icon: MapPinOff,
    title: "Location Access Denied",
    message: "Please enable location access to use this feature.",
    color: "text-yellow-500",
  },
  generic: {
    icon: AlertCircle,
    title: "Something Went Wrong",
    message: "An unexpected error occurred. Please try again.",
    color: "text-red-500",
  },
};

export function ErrorState({
  type = "generic",
  title,
  message,
  error,
  onRetry,
  retryLabel = "Try Again",
  showDetails = false,
  className,
  size = "md",
  variant = "card",
}: ErrorStateProps) {
  const config = ERROR_CONFIG[type];
  const Icon = config.icon;

  const displayTitle = title || config.title;
  const displayMessage = message || config.message;

  const sizes = {
    sm: {
      container: "p-4",
      icon: "h-8 w-8",
      title: "text-sm",
      message: "text-xs",
    },
    md: {
      container: "p-6",
      icon: "h-12 w-12",
      title: "text-base",
      message: "text-sm",
    },
    lg: {
      container: "p-8",
      icon: "h-16 w-16",
      title: "text-lg",
      message: "text-base",
    },
  };

  const sizeClasses = sizes[size];

  const content = (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center",
        sizeClasses.container,
        className,
      )}
    >
      {/* Icon */}
      <div className={cn("mb-3", config.color)}>
        <Icon className={sizeClasses.icon} />
      </div>

      {/* Title */}
      <h3
        className={cn("font-semibold text-foreground mb-2", sizeClasses.title)}
      >
        {displayTitle}
      </h3>

      {/* Message */}
      <p
        className={cn(
          "text-muted-foreground max-w-md mb-4",
          sizeClasses.message,
        )}
      >
        {displayMessage}
      </p>

      {/* Error Details (Dev Mode) */}
      {showDetails && error && (
        <details className="mb-4 text-left w-full max-w-md">
          <summary className="cursor-pointer text-xs text-muted-foreground hover:text-foreground">
            Technical Details
          </summary>
          <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-x-auto">
            {error.message}
            {error.stack && `\n\n${error.stack}`}
          </pre>
        </details>
      )}

      {/* Retry Button */}
      {onRetry && (
        <Button onClick={onRetry} variant="default" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          {retryLabel}
        </Button>
      )}
    </div>
  );

  if (variant === "card") {
    return <Card className="bg-card border-border">{content}</Card>;
  }

  if (variant === "full") {
    return (
      <div className="flex items-center justify-center min-h-[400px] bg-background">
        {content}
      </div>
    );
  }

  return content;
}

/**
 * Parse error and determine its type
 */
export function getErrorType(error: Error): ErrorType {
  const message = error.message.toLowerCase();

  if (message.includes("quota") || message.includes("limit")) {
    return "quota";
  }
  if (
    message.includes("network") ||
    message.includes("fetch") ||
    message.includes("connection")
  ) {
    return "network";
  }
  if (message.includes("unauthorized") || message.includes("authentication")) {
    return "authentication";
  }
  if (message.includes("not found")) {
    return "not-found";
  }
  if (message.includes("timeout")) {
    return "timeout";
  }
  if (message.includes("location")) {
    return "location-access";
  }
  if (message.includes("server") || message.includes("500")) {
    return "server";
  }

  return "generic";
}
