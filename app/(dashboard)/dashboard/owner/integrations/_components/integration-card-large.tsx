import { AlertTriangle, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import type { IntegrationStatus } from "@/app/actions/owner/owner-health";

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
            <div className="p-2 rounded-full bg-success-bg/10">
              <CheckCircle className="h-6 w-6 text-success" />
            </div>
          )}
          {integration.status === "degraded" && (
            <div className="p-2 rounded-full bg-warning-bg/10">
              <AlertTriangle className="h-6 w-6 text-warning" />
            </div>
          )}
          {integration.status === "offline" && (
            <div className="p-2 rounded-full bg-danger-bg/10">
              <XCircle className="h-6 w-6 text-danger" />
            </div>
          )}
          <div>
            <h3 className="font-semibold">{integration.name}</h3>
            <p className="text-sm text-muted-foreground">
              {integration.description}
            </p>
          </div>
        </div>
        <Badge
          variant={
            integration.status === "online"
              ? "default"
              : integration.status === "degraded"
                ? "secondary"
                : "destructive"
          }
          className="text-xs"
        >
          {integration.status.toUpperCase()}
        </Badge>
      </div>

      {(integration.errorMessage ?? "") !== "" && (
        <div className="p-3 rounded bg-danger-bg/10 border border-danger-border/20 mb-4">
          <p className="text-sm text-danger">{integration.errorMessage}</p>
        </div>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div>
          <div className="text-xs text-muted-foreground mb-1">Latency</div>
          <div className="font-mono text-sm">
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
              <div className="font-mono text-sm">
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
