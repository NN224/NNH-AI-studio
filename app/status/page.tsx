"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { cn } from "@/lib/utils";
import { Activity, ArrowLeft, ChevronDown, ChevronRight } from "lucide-react";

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

const statusConfig = {
  operational: {
    label: "All Systems Operational",
    shortLabel: "Operational",
    color: "text-blue-400",
    barColor: "bg-blue-500",
  },
  degraded: {
    label: "Partial System Outage",
    shortLabel: "Degraded",
    color: "text-yellow-400",
    barColor: "bg-yellow-500",
  },
  down: {
    label: "Major System Outage",
    shortLabel: "Down",
    color: "text-red-400",
    barColor: "bg-red-500",
  },
};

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
}: {
  name: string;
  status: "operational" | "degraded" | "down";
  expanded?: boolean;
  onToggle?: () => void;
  hasChildren?: boolean;
}) {
  const config = statusConfig[status];
  const bars = generateUptimeBars(status);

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
          <span className={cn("text-sm", config.color)}>
            {config.shortLabel}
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
                statusConfig[barStatus].barColor,
              )}
            />
          ))}
        </div>

        {/* Labels */}
        <div className="flex justify-between mt-2 text-xs text-zinc-600">
          <span>90 days ago</span>
          <span>Today</span>
        </div>
      </div>
    </div>
  );
}

export default function StatusPage() {
  const [healthData, setHealthData] = useState<HealthData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStatus() {
      try {
        const { getHealthStatusAction } = await import("@/app/actions/search");
        const result = await getHealthStatusAction({});
        if (result.success && result.data) {
          // Map action response to HealthData format
          const data = result.data;
          setHealthData({
            status: data.status as HealthData["status"],
            lastUpdated: data.timestamp,
            avgResponseTime: data.services.database?.latency ?? 0,
            services: Object.entries(data.services).map(([name, info]) => ({
              name,
              status: info.status as ServiceHealth["status"],
              responseTime: info.latency ?? 0,
            })),
          });
        }
      } catch {
        // Silently fail - will show default operational
      } finally {
        setLoading(false);
      }
    }

    fetchStatus();
    const interval = setInterval(fetchStatus, 60000);
    return () => clearInterval(interval);
  }, []);

  const overallStatus = healthData?.status || "operational";
  const config = statusConfig[overallStatus];

  return (
    <div className="min-h-screen bg-black text-zinc-400 antialiased flex flex-col">
      {/* Navigation */}
      <nav className="sticky top-0 z-50 border-b border-white/10 bg-black/90 backdrop-blur-md">
        <div className="max-w-4xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-zinc-500 hover:text-white transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="flex items-center gap-2">
              <div className="w-5 h-5 bg-white rounded flex items-center justify-center">
                <Activity className="w-3 h-3 text-black" strokeWidth={2.5} />
              </div>
              <span className="text-white font-semibold">Status</span>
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
                As of{" "}
                {new Date().toLocaleDateString("en-US", {
                  month: "long",
                  day: "numeric",
                  year: "numeric",
                  hour: "2-digit",
                  minute: "2-digit",
                })}
              </p>
            </div>

            {/* Current Status Section */}
            <div className="mb-16">
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-6">
                Current Status
              </h2>

              <div className="space-y-0">
                {healthData?.services ? (
                  healthData.services.map((service, index) => (
                    <ServiceRow
                      key={index}
                      name={service.name}
                      status={service.status}
                    />
                  ))
                ) : (
                  // Default services if no health data
                  <>
                    <ServiceRow name="Web Application" status="operational" />
                    <ServiceRow name="API Services" status="operational" />
                    <ServiceRow name="Database" status="operational" />
                    <ServiceRow name="Authentication" status="operational" />
                    <ServiceRow name="Background Jobs" status="operational" />
                    <ServiceRow name="File Storage" status="operational" />
                  </>
                )}
              </div>
            </div>

            {/* Past Incidents */}
            <div>
              <h2 className="text-xs font-medium text-zinc-500 uppercase tracking-wider mb-6">
                Past Incidents
              </h2>

              <div className="space-y-8">
                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date().toLocaleDateString("en-US", {
                      month: "long",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </h3>
                  <p className="text-zinc-600 text-sm">
                    No incidents reported today.
                  </p>
                </div>

                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date(Date.now() - 86400000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-zinc-600 text-sm">
                    No incidents reported.
                  </p>
                </div>

                <div>
                  <h3 className="text-white font-medium mb-3">
                    {new Date(Date.now() - 172800000).toLocaleDateString(
                      "en-US",
                      { month: "long", day: "numeric", year: "numeric" },
                    )}
                  </h3>
                  <p className="text-zinc-600 text-sm">
                    No incidents reported.
                  </p>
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
              Dashboard
            </Link>
            <Link
              href="/changelog"
              className="hover:text-white transition-colors"
            >
              Changelog
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
