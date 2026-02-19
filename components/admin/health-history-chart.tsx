"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SystemHealthLog } from "@/lib/db/schema";

interface HealthHistoryChartProps {
  logs: SystemHealthLog[];
}

export function HealthHistoryChart({
  logs,
}: HealthHistoryChartProps): React.JSX.Element {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Health Check Timeline</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-center py-8">
          Chart visualization coming soon
        </p>
        <p className="text-sm text-muted-foreground text-center">
          {logs.length} logs available
        </p>
      </CardContent>
    </Card>
  );
}
