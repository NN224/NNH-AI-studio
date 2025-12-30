"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  checkIntegrationsAction,
  type IntegrationsResult,
  type IntegrationStatus,
} from "@/app/actions/owner/health-check";
import { RefreshCw, XCircle } from "lucide-react";

function StatusDot({ status }: { status: IntegrationStatus["status"] }) {
  const colors = {
    online: "bg-green-500",
    offline: "bg-red-500",
    degraded: "bg-yellow-500",
  };

  return (
    <span className="relative flex h-3 w-3">
      {status === "online" && (
        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75" />
      )}
      <span
        className={`relative inline-flex rounded-full h-3 w-3 ${colors[status]}`}
      />
    </span>
  );
}

function IntegrationCard({
  title,
  services,
}: {
  title: string;
  services: IntegrationStatus[];
}) {
  const allOnline = services.every((s) => s.status === "online");
  const allOffline = services.every((s) => s.status === "offline");
  const overallStatus: IntegrationStatus["status"] = allOnline
    ? "online"
    : allOffline
      ? "offline"
      : "degraded";

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <StatusDot status={overallStatus} />
      </CardHeader>
      <CardContent className="space-y-3">
        {services.map((service) => (
          <div key={service.name} className="space-y-1">
            <div className="flex items-center justify-between text-sm">
              <div className="flex items-center gap-2">
                <StatusDot status={service.status} />
                <span>{service.name}</span>
              </div>
              {service.latency >= 0 && (
                <span className="text-muted-foreground text-xs">
                  {service.latency}ms
                </span>
              )}
            </div>
            {service.errorMessage && (
              <code className="block text-xs bg-red-50 dark:bg-red-950 text-red-600 dark:text-red-400 p-2 rounded border border-red-200 dark:border-red-800 break-all">
                {service.errorMessage}
              </code>
            )}
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

export function IntegrationsCard() {
  const [result, setResult] = useState<IntegrationsResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkIntegrations = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await checkIntegrationsAction({});
      if (response.success && response.data) {
        setResult(response.data);
      } else {
        setError(response.error || "Failed to check integrations");
      }
    } catch {
      setError("An unexpected error occurred");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    checkIntegrations();
  }, []);

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <RefreshCw className="h-6 w-6 animate-spin text-muted-foreground" />
          <span className="ml-2 text-muted-foreground">
            Checking integrations...
          </span>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-6">
          <div className="flex items-center gap-2 text-red-600 dark:text-red-400 mb-4">
            <XCircle className="h-5 w-5" />
            <span>{error}</span>
          </div>
          <Button onClick={checkIntegrations} variant="outline">
            <RefreshCw className="h-4 w-4 mr-2" />
            Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (!result) return null;

  // Group integrations by category
  const googleServices = result.integrations.filter((i) =>
    i.name.includes("Google")
  );
  const aiServices = result.integrations.filter(
    (i) => i.name.includes("Gemini") || i.name.includes("Anthropic")
  );
  const backgroundServices = result.integrations.filter((i) =>
    i.name.includes("Inngest")
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-sm text-muted-foreground">
          Last checked: {new Date(result.checkedAt).toLocaleTimeString()}
        </span>
        <Button onClick={checkIntegrations} variant="outline" size="sm">
          <RefreshCw className="h-4 w-4 mr-2" />
          Refresh
        </Button>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <IntegrationCard
          title="Google Business Profile"
          services={googleServices}
        />
        <IntegrationCard title="AI Models" services={aiServices} />
        <IntegrationCard
          title="Background Jobs (Inngest)"
          services={backgroundServices}
        />
      </div>
    </div>
  );
}
