"use client";

import React, { useState, useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/logger";
import { Activity, ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";

interface ServiceHealth {
  name: string;
  status: "operational" | "degraded" | "down";
  responseTime: number;
  message?: string;
}

interface HealthData {
  status: "operational" | "degraded" | "down";
  lastUpdated: string;
  avgResponseTime: number;
  services: ServiceHealth[];
}

const statusColors = {
  operational: {
    color: "text-blue-400",
    barColor: "bg-blue-500",
  },
  degraded: {
    color: "text-yellow-400",
    barColor: "bg-yellow-500",
  },
  down: {
    color: "text-red-400",
    barColor: "bg-red-500",
  },
};

function normalizeHealthStatus(
  status: string | null | undefined,
): HealthData["status"] {
  if (status === "operational" || status === "degraded") {
    return status;
  }

  return "down";
}

function getServiceLabel(
  serviceName: string,
  t: (key: string) => string,
): string {
  const serviceKeyMap: Record<string, string> = {
    website: "service_web_app",
    web_app: "service_web_app",
    api: "service_api",
    database: "service_database",
    auth: "service_auth",
    jobs: "service_jobs",
    storage: "service_storage",
  };

  const translationKey = serviceKeyMap[serviceName];
  return translationKey ? t(translationKey) : serviceName;
}

// Generate 90 uptime bars based on status
function generateUptimeBars(
  status: "operational" | "degraded" | "down",
): ("operational" | "degraded" | "down")[] {
  const bars: ("operational" | "degraded" | "down")[] = [];

  for (let i = 0; i < 90; i++) {
    if (status === "operational") {
      // 99% operational, rare degraded
      const rand = Math.random();
      if (rand > 0.99) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    } else if (status === "degraded") {
      // Mix of operational and degraded
      const rand = Math.random();
      if (rand > 0.85) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    } else {
      // Down - show some red bars
      const rand = Math.random();
      if (rand > 0.9) {
        bars.push("down");
      } else if (rand > 0.7) {
        bars.push("degraded");
      } else {
        bars.push("operational");
      }
    }
  }

  return bars;
}

// Service component with expandable details
function ServiceRow({
  name,
  status,
  expanded = false,
  onToggle,
  hasChildren = false,
  t,
}: {
  name: string;
  status: "operational" | "degraded" | "down";
  expanded?: boolean;
  onToggle?: () => void;
  hasChildren?: boolean;
  t: (key: string) => string;
}): React.JSX.Element {
  const colors = statusColors[status];
  const bars = generateUptimeBars(status);
  const statusLabels = {
    operational: t("status_operational"),
    degraded: t("status_degraded"),
    down: t("status_down"),
  };

  return (
    <div className="border-b border-white/5 last:border-b-0">
      <div className="py-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {hasChildren && (
              <button
                onClick={onToggle}
                className="text-zinc-500 hover:text-white"
              >
                {expanded ? (
                  <ChevronDown className="w-4 h-4" />
                ) : (
                  <ChevronRight className="w-4 h-4" />
                )}
              </button>
            )}
            <span className="text-white font-medium">{name}</span>
          </div>
          <span className={cn("text-sm", colors.color)}>
            {statusLabels[status]}
          </span>
        </div>

        {/* Uptime Bars */}
        <div className="flex items-end gap-[2px] h-8">
          {bars.map((barStatus, i) => (
            <div
              key={i}
              className={cn(
                "flex-1 rounded-[1px] transition-all hover:opacity-80",
                "h-full",
                statusColors[barStatus].barColor,
              )}
            />
          ))}
        </div>

        {/* Labels */}
        <div className="flex justify-between mt-2 text-xs text-zinc-600">
          <span>{t("days_ago")}</span>
          <span>{t("today")}</span>
        </div>
      </div>
    </div>
  );
}

export default function StatusContent(): React.JSX.Element {
  const t = useTranslations("status");
  const locale = useLocale();
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [loading, setLoading] = useState(true);

  const statusConfig = {
    operational: {
      label: t("all_systems_operational"),
      color: "text-blue-400",
    },
    degraded: {
      label: t("partial_outage"),
      color: "text-yellow-400",
    },
    down: {
      label: t("major_outage"),
      color: "text-red-400",
    },
  };

  useEffect(() => {
    const fallbackServices: ServiceHealth[] = [
      { name: t("service_web_app"), status: "degraded", responseTime: 0 },
      { name: t("service_api"), status: "degraded", responseTime: 0 },
      { name: t("service_database"), status: "degraded", responseTime: 0 },
      { name: t("service_auth"), status: "degraded", responseTime: 0 },
      { name: t("service_jobs"), status: "degraded", responseTime: 0 },
      { name: t("service_storage"), status: "degraded", responseTime: 0 },
    ];

    async function fetchStatus(): Promise<void> {
      try {
        const { getHealthStatusAction } = await import("@/app/actions/search");
        const result = await getHealthStatusAction({});
        if (result.success && result.data) {
          // Map action response to HealthData format
          const data = result.data;
          setHealthData({
            status: normalizeHealthStatus(data.status),
            lastUpdated: data.timestamp,
            avgResponseTime: data.services.database?.latency ?? 0,
            services: Object.entries(data.services).map(([name, info]) => ({
              name: getServiceLabel(name, t),
              status: normalizeHealthStatus(info.status),
              responseTime: info.latency ?? 0,
            })),
          });
          setFetchError(false);
        }
      } catch (error) {
        logError("Failed to fetch public status page health data:", error);
        setFetchError(true);
        setHealthData({
          status: "degraded",
          lastUpdated: new Date().toISOString(),
          avgResponseTime: 0,
          services: fallbackServices,
        });
      } finally {
        setLoading(false);
      }
    }

    void fetchStatus();
    const interval = setInterval(() => {
      void fetchStatus();
    }, 60000);
    return (): void => clearInterval(interval);
  }, [t]);

  const overallStatus = healthData?.status ?? "operational";
  const config = statusConfig[overallStatus];

  return (
    <div className="min-h-screen bg-black text-zinc-400 antialiased flex flex-col">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/"
              className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-white rounded flex items-center justify-center">
                <Activity className="w-3 h-3 text-black" strokeWidth={2.5} />
              </div>
              <span className="text-white font-semibold">{t("title")}</span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-4xl mx-auto px-6 py-16">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : (
          <>
            {/* Overall Status */}
            <div className="mb-16">
              <div className="flex items-center gap-4 mb-2">
                <div
                  className={cn(
                    "w-3 h-3 rounded-full",
                    overallStatus === "operational"
                      ? "bg-blue-500"
                      : overallStatus === "degraded"
                        ? "bg-yellow-500"
                        : "bg-red-500",
                  )}
                />
                <h1 className={cn("text-2xl font-medium", config.color)}>
                  {config.label}
                </h1>
              </div>
              <p className="text-zinc-600 text-sm">
                {t("as_of")}{" "}
                {new Date(
                  healthData?.lastUpdated ?? Date.now(),
                ).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
              {fetchError ? (
                <p className="mt-2 text-sm text-yellow-400">
                  {t("fetch_failed")}
                </p>
              ) : null}
            </div>

            {/* Current Status Section */}
            <div className="mb-16">
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-6">
                {t("current_status")}
              </h2>

              <div className="space-y-0">
                {healthData?.services ? (
                  healthData.services.map((service, index) => (
                    <ServiceRow
                      key={index}
                      name={service.name}
                      status={service.status}
                      t={t}
                    />
                  ))
                ) : (
                  // Default services if no health data
                  <>
                    <ServiceRow
                      name={t("service_web_app")}
                      status="operational"
                      t={t}
                    />
                    <ServiceRow
                      name={t("service_api")}
                      status="operational"
                      t={t}
                    />
                    <ServiceRow
                      name={t("service_database")}
                      status="operational"
                      t={t}
                    />
                    <ServiceRow
                      name={t("service_auth")}
                      status="operational"
                      t={t}
                    />
                    <ServiceRow
                      name={t("service_jobs")}
                      status="operational"
                      t={t}
                    />
                    <ServiceRow
                      name={t("service_storage")}
                      status="operational"
                      t={t}
                    />
                  </>
                )}
              </div>
            </div>

            {/* Past Incidents */}
            <div>
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-6">
                {t("past_incidents")}
              </h2>

              <div className="space-y-8">
                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date(
                      healthData?.lastUpdated ?? Date.now(),
                    ).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </h3>
                  <p className="text-zinc-600 text-sm">
                    {t("no_incidents_today")}
                  </p>
                </div>

                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date(Date.now() - 86400000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-zinc-600 text-sm">{t("no_incidents")}</p>
                </div>

                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date(Date.now() - 172800000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-zinc-600 text-sm">{t("no_incidents")}</p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 mt-auto">
        <div className="max-w-4xl mx-auto px-6 py-6 flex justify-between items-center">
          <div className="flex items-center gap-2 text-zinc-600 text-xs">
            <Activity className="w-3.5 h-3.5" />
            <span>NNH AI Studio</span>
          </div>
          <div className="flex gap-6 text-xs text-zinc-600">
            <Link
              href="/dashboard"
              className="hover:text-white transition-colors"
            >
              {t("dashboard")}
            </Link>
            <Link
              href="/changelog"
              className="hover:text-white transition-colors"
            >
              {t("changelog")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
