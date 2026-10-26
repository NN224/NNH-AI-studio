"use client";

import React, { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { LocalizedLink as Link } from "@/components/i18n/localized-link";
import { SiteFooter, SiteHeader } from "@/components/marketing";
import { HairlineColumns } from "@/components/marketing/blueprint/hairline-columns";
import { PageHero } from "@/components/marketing/blueprint/page-hero";
import { SectionFrame } from "@/components/marketing/blueprint/section-frame";
import { SectionHeader } from "@/components/marketing/blueprint/section-header";
import { Button } from "@/components/ui/button";
import { getBcp47Locale } from "@/lib/i18n/locale";
import { logError } from "@/lib/logger";
import { cn } from "@/lib/utils";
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

const DEFAULT_SERVICE_KEYS = [
  "service_web_app",
  "service_api",
  "service_database",
  "service_auth",
  "service_jobs",
  "service_storage",
] as const;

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
  return translationKey !== undefined ? t(translationKey) : serviceName;
}

export default function StatusContent(): React.JSX.Element {
  const t = useTranslations("status");
  const tb = useTranslations("blueprint_info");
  const locale = useLocale();
  const bcp47Locale = getBcp47Locale(locale);
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [fetchError, setFetchError] = useState(false);
  const [loading, setLoading] = useState(true);

  const statusConfig = {
    operational: {
      label: t("all_systems_operational"),
      color: "text-success",
      dot: "bg-success-bg",
    },
    degraded: {
      label: t("partial_outage"),
      color: "text-warning",
      dot: "bg-warning-bg",
    },
    down: {
      label: t("major_outage"),
      color: "text-danger",
      dot: "bg-danger-bg",
    },
  };

  useEffect(() => {
    const fallbackServices: ServiceHealth[] = DEFAULT_SERVICE_KEYS.map(
      (key) => ({
        name: t(key),
        status: "degraded",
        responseTime: 0,
      }),
    );

    async function fetchStatus(): Promise<void> {
      try {
        const { getHealthStatusAction } = await import("@/app/actions/search");
        const result = await getHealthStatusAction({});
        if (result.success && result.data) {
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
  const baseTimestamp = healthData?.lastUpdated
    ? new Date(healthData.lastUpdated).getTime()
    : Date.now();

  const incidentDays = [
    {
      date: new Date(baseTimestamp),
      message: t("no_incidents_today"),
    },
    {
      date: new Date(Date.now() - 86400000),
      message: t("no_incidents"),
    },
    {
      date: new Date(Date.now() - 172800000),
      message: t("no_incidents"),
    },
  ];

  return (
    <div className="relative min-h-screen overflow-x-clip bg-background text-foreground selection:bg-primary/20">
      <SiteHeader />
      <main>
        <PageHero
          eyebrow={tb("status_hero_eyebrow")}
          before={tb("status_hero_before")}
          accent={tb("status_hero_accent")}
        >
          <div className="flex w-full flex-col gap-4 rounded-md border border-border bg-card p-6 sm:flex-row sm:items-center sm:justify-between">
            {loading ? (
              <div className="flex items-center gap-3">
                <div
                  aria-hidden="true"
                  className="size-4 animate-spin rounded-full border-2 border-foreground border-t-transparent"
                />
                <span className="text-sm font-medium text-muted-foreground">
                  {t("title")}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className={cn("size-3 rounded-full", config.dot)}
                  />
                  <p className={cn("text-xl font-semibold", config.color)}>
                    {config.label}
                  </p>
                </div>
                <p className="text-sm tabular-nums text-muted-foreground">
                  {t("as_of")}{" "}
                  {new Date(baseTimestamp).toLocaleDateString(bcp47Locale, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
                {fetchError ? (
                  <p className="text-sm text-warning">{t("fetch_failed")}</p>
                ) : null}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2">
              <Button asChild variant="outline" size="sm">
                <Link href="/dashboard">{t("dashboard")}</Link>
              </Button>
              <Button asChild variant="outline" size="sm">
                <Link href="/changelog">{t("changelog")}</Link>
              </Button>
            </div>
          </div>
        </PageHero>

        <SectionFrame
          index="02"
          className="flex flex-col gap-10 py-16 lg:py-24"
        >
          <SectionHeader
            eyebrow={tb("status_services_eyebrow")}
            before={tb("status_services_before")}
            accent={tb("status_services_accent")}
          />

          {loading ? (
            <div className="flex items-center justify-center rounded-md border border-border bg-card py-24">
              <div
                aria-hidden="true"
                className="size-6 animate-spin rounded-full border-2 border-foreground border-t-transparent"
              />
            </div>
          ) : (
            <div className="rounded-md border border-border bg-card px-6">
              <div className="border-b border-border py-4">
                <h3 className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {t("current_status")}
                </h3>
              </div>
              {healthData?.services
                ? healthData.services.map((service, index) => (
                    <ServiceRow
                      key={index}
                      name={service.name}
                      status={service.status}
                      t={t}
                    />
                  ))
                : DEFAULT_SERVICE_KEYS.map((key) => (
                    <ServiceRow
                      key={key}
                      name={t(key)}
                      status="operational"
                      t={t}
                    />
                  ))}
            </div>
          )}
        </SectionFrame>

        <SectionFrame
          index="03"
          className="flex flex-col gap-10 py-16 lg:py-24"
        >
          <SectionHeader
            eyebrow={tb("status_incidents_eyebrow")}
            before={tb("status_incidents_before")}
            accent={tb("status_incidents_accent")}
          />
          <HairlineColumns
            columns={3}
            framed
            items={incidentDays.map((item) => (
              <>
                <h3 className="text-lg font-semibold tabular-nums text-foreground">
                  {item.date.toLocaleDateString(bcp47Locale, {
                    month: "long",
                    day: "numeric",
                    year: "numeric",
                  })}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {item.message}
                </p>
              </>
            ))}
          />
        </SectionFrame>
      </main>
      <SiteFooter />
    </div>
  );
}
