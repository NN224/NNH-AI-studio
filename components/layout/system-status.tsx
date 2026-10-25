"use client";

import { useState, useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { useTranslations } from "next-intl";
import { cn } from "@/lib/utils";

type StatusLevel = "operational" | "degraded" | "down" | "unknown";

interface SystemStatus {
  level: StatusLevel;
  message?: string;
}

// Check system health via API
async function checkSystemStatus(): Promise<SystemStatus> {
  try {
    // Check if the app is responsive by hitting a lightweight endpoint
    const response = await fetch("/api/health", {
      method: "GET",
      cache: "no-store",
      signal: AbortSignal.timeout(5000), // 5 second timeout
    });

    if (response.ok) {
      return { level: "operational" };
    } else if (response.status >= 500) {
      return { level: "down" };
    } else {
      return { level: "degraded" };
    }
  } catch {
    // Network error or timeout - could be client-side issue
    return { level: "unknown" };
  }
}

const STATUS_CONFIG: Record<
  StatusLevel,
  { color: string; pulseColor: string; labelKey: string }
> = {
  operational: {
    color: "bg-success-bg",
    pulseColor: "bg-success-bg",
    labelKey: "status_operational",
  },
  degraded: {
    color: "bg-warning-bg",
    pulseColor: "bg-warning-bg",
    labelKey: "status_degraded",
  },
  down: {
    color: "bg-danger-bg",
    pulseColor: "bg-danger-bg",
    labelKey: "status_down",
  },
  unknown: {
    color: "bg-ui-6",
    pulseColor: "bg-ui-6",
    labelKey: "system_status",
  },
};

export function SystemStatus(): React.JSX.Element {
  const t = useTranslations("location_layout");
  const [status, setStatus] = useState<SystemStatus>({ level: "unknown" });

  useEffect(() => {
    const updateStatus = async (): Promise<void> => {
      const nextStatus = await checkSystemStatus();
      setStatus(nextStatus);
    };

    // Initial check
    void updateStatus();

    // Check every 60 seconds
    const interval = setInterval((): void => {
      void updateStatus();
    }, 60000);

    return (): void => {
      clearInterval(interval);
    };
  }, []);

  const config = STATUS_CONFIG[status.level];

  return (
    <Link
      href="/status"
      aria-label={t(config.labelKey)}
      className="flex items-center gap-1.5 hover:text-foreground transition-colors"
    >
      <span className="relative flex h-1.5 w-1.5">
        {status.level === "operational" && (
          <span
            className={cn(
              "animate-ping absolute inline-flex h-full w-full rounded-full opacity-75",
              config.pulseColor,
            )}
          />
        )}
        <span
          className={cn(
            "relative inline-flex rounded-full h-1.5 w-1.5",
            config.color,
          )}
        />
      </span>
      <span className="hidden sm:inline">{t(config.labelKey)}</span>
    </Link>
  );
}
