import { AlertTriangle, CheckCircle, Server, XCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import type { IntegrationsResult } from "@/app/actions/owner/owner-health";

interface IntegrationsStatsGridProps {
  summary: IntegrationsResult["summary"] | undefined;
}

export function IntegrationsStatsGrid({
  summary,
}: IntegrationsStatsGridProps): React.ReactElement {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <Card
        className={(summary?.online ?? 0) > 0 ? "border-success-border/30" : ""}
      >
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <CheckCircle className="h-8 w-8 text-success" />
            <div>
              <div className="text-2xl font-bold tabular-nums text-success">
                {summary?.online ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Online</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card
        className={
          (summary?.degraded ?? 0) > 0 ? "border-warning-border/30" : ""
        }
      >
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <AlertTriangle className="h-8 w-8 text-warning" />
            <div>
              <div className="text-2xl font-bold tabular-nums text-warning">
                {summary?.degraded ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Degraded</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card
        className={(summary?.offline ?? 0) > 0 ? "border-danger-border/30" : ""}
      >
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <XCircle className="h-8 w-8 text-danger" />
            <div>
              <div className="text-2xl font-bold tabular-nums text-danger">
                {summary?.offline ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">Offline</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-3">
            <Server className="h-8 w-8 text-muted-foreground" />
            <div>
              <div className="text-2xl font-bold tabular-nums">
                {summary?.total ?? 0}
              </div>
              <div className="text-xs text-muted-foreground">
                Total Services
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
