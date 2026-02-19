"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { AlertCircle, CheckCircle } from "lucide-react";
import { resolveAlert } from "@/app/actions/admin/alerts";
import { useServerAction } from "@/hooks/use-server-action";
import { useRouter } from "next/navigation";
import type { SystemAlert } from "@/lib/db/schema";

interface AlertsCardProps {
  alerts: SystemAlert[];
}

export function AlertsCard({ alerts }: AlertsCardProps): React.JSX.Element {
  const router = useRouter();
  const { execute: resolve, isPending } = useServerAction(resolveAlert, {
    successMessage: "Alert resolved",
    onSuccess: () => router.refresh(),
  });

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5" />
          Unresolved Alerts ({alerts.length})
        </CardTitle>
      </CardHeader>
      <CardContent>
        {alerts.length === 0 ? (
          <div className="text-center py-8">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-3" />
            <p className="text-muted-foreground">No active alerts</p>
          </div>
        ) : (
          <div className="space-y-3">
            {alerts.slice(0, 5).map((alert) => (
              <div
                key={alert.id}
                className="flex items-start justify-between p-3 border rounded-lg"
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        alert.severity === "critical"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {alert.severity}
                    </Badge>
                    <span className="text-sm font-medium">
                      {alert.component}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">
                    {alert.message}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(alert.createdAt).toLocaleString("ar-AE")}
                  </p>
                </div>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => void resolve({ alertId: alert.id })}
                  disabled={isPending}
                >
                  Resolve
                </Button>
              </div>
            ))}
            {alerts.length > 5 && (
              <p className="text-sm text-muted-foreground text-center pt-2">
                +{alerts.length - 5} more alerts
              </p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
