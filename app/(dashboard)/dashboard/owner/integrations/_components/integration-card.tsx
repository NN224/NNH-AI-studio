import { AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { IntegrationStatus } from "@/app/actions/owner/owner-health";

export function IntegrationCard({
  integration,
}: {
  integration: IntegrationStatus;
}): React.ReactElement {
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "online":
        return "border-green-500/30 bg-green-500/5";
      case "degraded":
        return "border-yellow-500/30 bg-yellow-500/5";
      case "offline":
        return "border-red-500/30 bg-red-500/5";
      default:
        return "";
    }
  };

  return (
    <Card size="compact" className={getStatusColor(integration.status)}>
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            {integration.status === "online" && (
              <CheckCircle className="h-4 w-4 text-green-500" />
            )}
            {integration.status === "degraded" && (
              <AlertTriangle className="h-4 w-4 text-yellow-500" />
            )}
            {integration.status === "offline" && (
              <XCircle className="h-4 w-4 text-red-500" />
            )}
            <span className="font-medium text-sm">{integration.name}</span>
          </div>
          <p className="text-xs text-muted-foreground mb-2">
            {integration.description}
          </p>
          <div className="flex items-center gap-3 text-xs">
            <Badge
              variant={
                integration.status === "online"
                  ? "default"
                  : integration.status === "degraded"
                    ? "secondary"
                    : "destructive"
              }
            >
              {integration.status}
            </Badge>
            {(integration.latency ?? 0) > 0 && (
              <span className="text-muted-foreground">
                {integration.latency}ms
              </span>
            )}
          </div>
          {(integration.errorMessage ?? "").trim() !== "" && (
            <p className="text-xs text-red-500 mt-2">
              {integration.errorMessage}
            </p>
          )}
        </div>
      </div>
    </Card>
  );
}
