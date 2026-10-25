"use client";
import React, { useState, useEffect } from "react";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { cn } from "@/lib/utils";
import { logError } from "@/lib/logger";
import { Activity, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useLocale, useTranslations } from "next-intl";
import { ServiceRow } from "./_components/service-row";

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

export default function StatusContent(): React.JSX.Element {
  const t = useTranslations("status");
  const locale = useLocale();
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [loading, setLoading] = useState(true);

  const statusConfig = {
    operational: {
      label: t("all_systems_operational"),
      color: "text-success",
    },
    degraded: {
      label: t("partial_outage"),
      color: "text-warning",
    },
    down: {
      label: t("major_outage"),
      color: "text-danger",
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
    <div className="min-h-screen bg-background text-muted-foreground antialiased flex flex-col">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b bg-background">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button asChild variant="ghost" size="icon-xs">
              <Link href="/">
                <ArrowLeft className="w-4 h-4 rtl:rotate-180" />
              </Link>
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-foreground rounded flex items-center justify-center">
                <Activity
                  className="w-3 h-3 text-background"
                  strokeWidth={2.5}
                />
              </div>
              <span className="text-foreground font-semibold">
                {t("title")}
              </span>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="flex-grow w-full max-w-7xl mx-auto px-6 lg:px-10 py-16">
        {loading ? (
          <div className="flex items-center justify-center py-32">
            <div className="w-6 h-6 border-2 border-foreground border-t-transparent rounded-full animate-spin" />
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
                      ? "bg-success-bg"
                      : overallStatus === "degraded"
                        ? "bg-warning-bg"
                        : "bg-danger-bg",
                  )}
                />
                <h1 className={cn("text-2xl font-medium", config.color)}>
                  {config.label}
                </h1>
              </div>
              <p className="text-muted-foreground text-sm">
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
                <p className="mt-2 text-sm text-warning">{t("fetch_failed")}</p>
              ) : null}
            </div>

            {/* Current Status Section */}
            <div className="mb-16">
              <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-6">
                {t("current_status")}
              </h2>

              <Card size="compact" className="space-y-0 px-6 py-0">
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
              </Card>
            </div>

            {/* Past Incidents */}
            <div>
              <h2 className="text-xs font-medium text-muted-foreground uppercase tracking-wider mb-6">
                {t("past_incidents")}
              </h2>

              <div className="space-y-8">
                <div>
                  <h3 className="text-foreground font-medium mb-3">
                    {new Date(
                      healthData?.lastUpdated ?? Date.now(),
                    ).toLocaleDateString(locale === "ar" ? "ar-AE" : "en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {t("no_incidents_today")}
                  </p>
                </div>

                <div>
                  <h3 className="text-foreground font-medium mb-3">
                    {new Date(Date.now() - 86400000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {t("no_incidents")}
                  </p>
                </div>

                <div>
                  <h3 className="text-foreground font-medium mb-3">
                    {new Date(Date.now() - 172800000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-muted-foreground text-sm">
                    {t("no_incidents")}
                  </p>
                </div>
              </div>
            </div>
          </>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t mt-auto">
        <div className="max-w-7xl mx-auto px-6 lg:px-10 py-6 flex justify-between items-center">
          <div className="flex items-center gap-2 text-muted-foreground text-xs">
            <Activity className="w-3.5 h-3.5" />
            <span>NNH AI Studio</span>
          </div>
          <div className="flex gap-6 text-xs text-muted-foreground">
            <Link
              href="/dashboard"
              className="hover:text-foreground transition-colors"
            >
              {t("dashboard")}
            </Link>
            <Link
              href="/changelog"
              className="hover:text-foreground transition-colors"
            >
              {t("changelog")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
