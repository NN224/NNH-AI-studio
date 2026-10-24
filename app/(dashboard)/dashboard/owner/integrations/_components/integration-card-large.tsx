import { AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { IntegrationStatus } from "@/app/actions/owner/owner-health";
import { getStatusText } from "./integration-helpers";

export function IntegrationCardLarge({
  integration,
}: {
  integration: IntegrationStatus;
}): React.ReactElement {
  const getStatusColor = (status: string): string => {
    switch (status) {
      case "online":
        return "border-success-border/30";
      case "degraded":
        return "border-warning-border/30";
      case "offline":
        return "border-danger-border/30";
      default:
        return "";
    }
  };

  return (
    <Card
      size="compact"
      className={`p-6 ${getStatusColor(integration.status)}`}
    >
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          {integration.status === "online" && (
            <CheckCircle className="h-6 w-6 text-success" />
          )}
          {integration.status === "degraded" && (
            <AlertTriangle className="h-6 w-6 text-warning" />
          )}
          {integration.status === "offline" && (
            <XCircle className="h-6 w-6 text-danger" />
          )}
          <div>
            <h3 className="font-semibold">{integration.name}</h3>
            <p className="text-sm text-muted-foreground">
              {integration.description}
            </p>
          </div>
        </div>
        <Badge variant="outline" className={getStatusText(integration.status)}>
          {integration.status.toUpperCase()}
        </Badge>
      </div>

      {(integration.errorMessage ?? "") !== "" && (
        <p className="mb-4 text-sm text-danger">{integration.errorMessage}</p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">Latency</div>
          <div className="font-mono text-sm tabular-nums">
            {integration.latency > 0 ? `${integration.latency}ms` : "N/A"}
          </div>
        </div>
        {integration.details !== null &&
          integration.details !== undefined &&
          Object.entries(integration.details).map(([key, value]) => (
            <div key={key}>
              <div className="text-xs text-muted-foreground mb-1 capitalize">
                {key.replace(/([A-Z])/g, " $1").trim()}
              </div>
              <div className="font-mono text-sm tabular-nums">
                {typeof value === "boolean"
                  ? value
                    ? "Yes"
                    : "No"
                  : String(value)}
              </div>
            </div>
          ))}
      </div>
    </Card>
  );
}
