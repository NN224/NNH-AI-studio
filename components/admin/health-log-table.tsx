"use client";

import { useLocale } from "next-intl";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { SystemHealthLog } from "@/lib/db/schema";
import { formatLocaleDate } from "@/lib/utils";

interface HealthLogTableProps {
  logs: SystemHealthLog[];
}

export function HealthLogTable({
  logs,
}: HealthLogTableProps): React.JSX.Element {
  const locale = useLocale();

  return (
    <Card>
      <CardHeader>
        <CardTitle>Health Check Logs</CardTitle>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Component</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Response Time</TableHead>
              <TableHead>Checked At</TableHead>
              <TableHead>Error</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.slice(0, 20).map((log) => (
              <TableRow key={log.id}>
                <TableCell className="font-medium">{log.checkType}</TableCell>
                <TableCell>
                  <Badge
                    variant={
                      log.status === "healthy"
                        ? "default"
                        : log.status === "critical"
                          ? "destructive"
                          : "secondary"
                    }
                  >
                    {log.status}
                  </Badge>
                </TableCell>
                <TableCell>
                  {log.responseTime !== null && log.responseTime !== undefined
                    ? `${log.responseTime}ms`
                    : "N/A"}
                </TableCell>
                <TableCell>
                  {formatLocaleDate(log.checkedAt, locale, {
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">
                  {(log.errorMessage ?? "") !== "" ? log.errorMessage : "-"}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
        {logs.length > 20 && (
          <p className="text-sm text-muted-foreground text-center mt-4">
            Showing 20 of {logs.length} logs
          </p>
        )}
      </CardContent>
    </Card>
  );
}
