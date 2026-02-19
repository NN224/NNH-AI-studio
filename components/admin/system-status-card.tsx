"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, AlertCircle, XCircle, Clock } from "lucide-react";
import type { HealthCheckResult } from "@/app/actions/admin/types";

interface SystemStatusCardProps {
  checks: HealthCheckResult[];
}

export function SystemStatusCard({
  checks,
}: SystemStatusCardProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Clock className="h-5 w-5" />
          System Components Status
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {checks.length === 0 && (
            <p className="text-muted-foreground text-center py-8">
              No health checks available
            </p>
          )}

          {checks.map((check) => (
            <ComponentStatus key={check.component} check={check} />
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

function ComponentStatus({
  check,
}: {
  check: HealthCheckResult;
}): React.JSX.Element {
  const Icon = {
    healthy: CheckCircle2,
    warning: AlertCircle,
    critical: XCircle,
  }[check.status];

  const iconColor = {
    healthy: "text-green-500",
    warning: "text-yellow-500",
    critical: "text-red-500",
  }[check.status];

  const badgeVariant = {
    healthy: "default" as const,
    warning: "secondary" as const,
    critical: "destructive" as const,
  }[check.status];

  return (
    <div className="flex items-center justify-between p-3 border rounded-lg">
      <div className="flex items-center gap-3">
        <Icon className={`h-5 w-5 ${iconColor}`} />
        <div>
          <p className="font-medium">{check.component}</p>
          <p className="text-sm text-muted-foreground">{check.message}</p>
        </div>
      </div>
      <div className="flex items-center gap-3">
        {check.responseTime !== null && check.responseTime !== undefined && (
          <span className="text-sm text-muted-foreground">
            {check.responseTime}ms
          </span>
        )}
        <Badge variant={badgeVariant}>{check.status.toUpperCase()}</Badge>
      </div>
    </div>
  );
}
